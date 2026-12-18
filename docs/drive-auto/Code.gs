// Deploy on the user's own Google account. No outbound network, no public read API.
// Script properties: PCP_SECRET (64 lowercase hex), PCP_PROFILE (20 lowercase hex),
// PCP_FOLDER (private folder ID). No real credentials or folder IDs in this repository.
function pcpHex_(bytes) {
  return bytes.map(function(b){return ('0'+(b&255).toString(16)).slice(-2)}).join('');
}
function pcpHash_(text) {
  return pcpHex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,text,Utilities.Charset.UTF_8));
}
function pcpMac_(secret,fields) {
  var key=secret.match(/../g).map(function(x){var n=parseInt(x,16);return n>127?n-256:n;});
  return pcpHex_(Utilities.computeHmacSha256Signature(Utilities.newBlob(fields.join('\n')).getBytes(),key));
}
function pcpEqual_(a,b) {
  if(typeof a!=='string'||a.length!==b.length)return false;
  var diff=0;for(var i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);
  return diff===0;
}
function pcpReply_(o){return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);}
function pcpPrivate_(file){
  return file.getSharingAccess()===DriveApp.Access.PRIVATE &&
    file.getEditors().length===0 && file.getViewers().length===0 &&
    file.getOwner() && file.getOwner().getEmail()===Session.getEffectiveUser().getEmail();
}
function doPost(e){
  var lock=null;
  try{
    if(!e||!e.postData||e.postData.length>11000000)return pcpReply_({ok:false});
    var p=PropertiesService.getScriptProperties(),secret=p.getProperty('PCP_SECRET'),profile=p.getProperty('PCP_PROFILE'),folderId=p.getProperty('PCP_FOLDER');
    if(!/^[a-f0-9]{64}$/.test(secret||'')||!/^[a-f0-9]{20}$/.test(profile||'')||!/^[A-Za-z0-9_-]{10,200}$/.test(folderId||''))return pcpReply_({ok:false});
    var b=JSON.parse(e.postData.contents);
    if(b.id!==profile||!Number.isSafeInteger(b.at)||!Number.isSafeInteger(b.now)||
       Math.abs(Date.now()-b.now)>300000||b.at>b.now+300000||b.at<0||
       !/^[a-f0-9]{64}$/.test(b.digest||'')||typeof b.raw!=='string'||b.raw.length>5000000)return pcpReply_({ok:false});
    var fields=[b.id,b.at,b.digest,b.now];
    if(!pcpEqual_(b.mac,pcpMac_(secret,fields))||!pcpEqual_(pcpHash_(b.raw),b.digest))return pcpReply_({ok:false});
    var save=JSON.parse(b.raw),t=save.trainer,m=save.fmt===2?save.mz&&save.mz.m:save.mons;
    if(!t||!(t.id||t.since)||!save.adv||!Array.isArray(m)||!m.length||
       pcpHash_(JSON.stringify([t.id,t.since])).slice(0,20)!==profile)return pcpReply_({ok:false});
    lock=LockService.getScriptLock();if(!lock.tryLock(3000))return pcpReply_({ok:false});
    var last=Number(p.getProperty('PCP_LAST_AT')||0),lastDigest=p.getProperty('PCP_LAST_DIGEST');
    if(b.at<last||(b.at===last&&lastDigest!==b.digest))return pcpReply_({ok:false});
    var folder=DriveApp.getFolderById(folderId);
    if(!pcpPrivate_(folder))return pcpReply_({ok:false});
    var name='PokeCatch-'+profile+'-latest.json',fileId=p.getProperty('PCP_FILE'),file;
    // Reserve the newest accepted timestamp before any data write. Failed readback
    // can retry the same digest, but never roll back to an older signed request.
    p.setProperties({PCP_LAST_AT:String(b.at),PCP_LAST_DIGEST:b.digest});
    if(fileId){
      file=DriveApp.getFileById(fileId);
      var parents=file.getParents();
      if(file.isTrashed()||file.getName()!==name||!parents.hasNext()||parents.next().getId()!==folderId||parents.hasNext()||!pcpPrivate_(file))return pcpReply_({ok:false});
    }else{
      // Never overwrite an existing user file or an ambiguous prior deployment.
      if(folder.getFilesByName(name).hasNext())return pcpReply_({ok:false});
      file=folder.createFile(name,b.raw,'application/json');
      p.setProperty('PCP_FILE',file.getId());
    }
    if(!pcpPrivate_(file))return pcpReply_({ok:false});
    if(pcpHash_(file.getBlob().getDataAsString('UTF-8'))!==b.digest)file.setContent(b.raw);
    if(pcpHash_(file.getBlob().getDataAsString('UTF-8'))!==b.digest)return pcpReply_({ok:false});
    var ack={ok:true,id:b.id,at:b.at,digest:b.digest,mac:pcpMac_(secret,['ack'].concat(fields))};
    // Optional separate, authenticated summary. Never modify the save payload.
    try{
      if(typeof b.audit==='string'&&b.audit.length<64000){
        var h=pcpHash_(b.audit),list=JSON.parse(b.audit);
        if(Array.isArray(list)&&list.length<=30&&pcpEqual_(b.auditMac,pcpMac_(secret,['ug222'].concat(fields,[h])))){
          var an='PokeCatch-'+profile+'-underground.json',aid=p.getProperty('PCP_UG222'),af;
          if(aid)af=DriveApp.getFileById(aid);
          else if(!folder.getFilesByName(an).hasNext()){
            af=folder.createFile(an,b.audit,'application/json');p.setProperty('PCP_UG222',af.getId());
          }
          if(af&&!af.isTrashed()&&af.getName()===an&&pcpPrivate_(af)){
            var ap=af.getParents();
            if(ap.hasNext()&&ap.next().getId()===folderId&&!ap.hasNext()){
              if(pcpHash_(af.getBlob().getDataAsString('UTF-8'))!==h)af.setContent(b.audit);
              if(pcpHash_(af.getBlob().getDataAsString('UTF-8'))===h)ack.auditAck=pcpMac_(secret,['ug222-ack'].concat(fields,[h]));
            }
          }
        }
      }
    }catch(ignore){}
    return pcpReply_(ack);
  }catch(_){return pcpReply_({ok:false});}
  finally{if(lock)try{lock.releaseLock()}catch(_){}}
}
