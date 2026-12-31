'use strict';
// Amend only the two lower-board rules added after the original 67-point
// scorer. Leave the original ranking, pressure and drift oracle intact.
module.exports=function applyLowerEdgeRules(point,items){
  if(!point||point.y<151)return '';
  const distance=Math.min(point.x,272-point.x);
  const sign=point.left?-1:1;
  const outward=Math.max(0,Math.min(10,sign*point.drift));
  if(point.y<204&&(distance<38||(distance<45&&outward>=2))){
    const offset=46+.6*Math.max(0,40-distance)+outward;
    point.target=Math.round(136+sign*Math.min(56,offset));
    point.edge491=true;
    return 'side';
  }
  if(point.green&&point.y>=175&&(point.target-136)*sign<0){
    const reachable=items.filter(([x,y,tag,z])=>typeof tag==='string'&&tag!=='it:mega:alakazite'&&
      x>=0&&x<=272&&y>=0&&y<=254&&z>=0&&z<=3&&(y<204||(x>=24&&x<104)||(x>=168&&x<248)));
    if(reachable.length<=3){
      point.target=Math.round(point.aim);
      return 'green';
    }
  }
  return '';
};
