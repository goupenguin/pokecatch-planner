// ==UserScript==
// @name         Poke'Catch 规划器 v4.0.0
// @namespace    https://pokecatch-online.app/
// @version      4.0.0
// @description  Poke'Catch v4 整洁架构规划器（适配官方 v0.6.31）：培养指南五维具体收益、好友借出精算、极速老虎机与三槽纯本地备份。
// @author       Poke'Catch Planner Team
// @match        https://pokecatch-online.app/*
// @updateURL    https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner.user.js
// @downloadURL  https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/pcplanner.user.js
// @grant        none
// @run-at       document-idle
// ==/UserScript==
(function () {
  "use strict";
  if (globalThis.__PCP_USERSCRIPT_V4__) return;
  globalThis.__PCP_USERSCRIPT_V4__ = true;
  globalThis.__PCP_INLINE_SPECIES_MAP__ = {"1":{"n":"妙蛙种子"},"2":{"n":"妙蛙草"},"3":{"n":"妙蛙花"},"4":{"n":"小火龙"},"5":{"n":"火恐龙"},"6":{"n":"喷火龙"},"7":{"n":"杰尼龟"},"8":{"n":"卡咪龟"},"9":{"n":"水箭龟"},"10":{"n":"绿毛虫"},"11":{"n":"铁甲蛹"},"12":{"n":"巴大蝶"},"13":{"n":"独角虫"},"14":{"n":"铁壳蛹"},"15":{"n":"大针蜂"},"16":{"n":"波波"},"17":{"n":"比比鸟"},"18":{"n":"大比鸟"},"19":{"n":"小拉达"},"20":{"n":"拉达"},"21":{"n":"烈雀"},"22":{"n":"大嘴雀"},"23":{"n":"阿柏蛇"},"24":{"n":"阿柏怪"},"25":{"n":"皮卡丘"},"26":{"n":"雷丘"},"27":{"n":"穿山鼠"},"28":{"n":"穿山王"},"29":{"n":"尼多兰"},"30":{"n":"尼多娜"},"31":{"n":"尼多后"},"32":{"n":"尼多朗"},"33":{"n":"尼多力诺"},"34":{"n":"尼多王"},"35":{"n":"皮皮"},"36":{"n":"皮可西"},"37":{"n":"六尾"},"38":{"n":"九尾"},"39":{"n":"胖丁"},"40":{"n":"胖可丁"},"41":{"n":"超音蝠"},"42":{"n":"大嘴蝠"},"43":{"n":"走路草"},"44":{"n":"臭臭花"},"45":{"n":"霸王花"},"46":{"n":"派拉斯"},"47":{"n":"派拉斯特"},"48":{"n":"毛球"},"49":{"n":"摩鲁蛾"},"50":{"n":"地鼠"},"51":{"n":"三地鼠"},"52":{"n":"喵喵"},"53":{"n":"猫老大"},"54":{"n":"可达鸭"},"55":{"n":"哥达鸭"},"56":{"n":"猴怪"},"57":{"n":"火暴猴"},"58":{"n":"卡蒂狗"},"59":{"n":"风速狗"},"60":{"n":"蚊香蝌蚪"},"61":{"n":"蚊香君"},"62":{"n":"蚊香泳士"},"63":{"n":"凯西"},"64":{"n":"勇基拉"},"65":{"n":"胡地"},"66":{"n":"腕力"},"67":{"n":"豪力"},"68":{"n":"怪力"},"69":{"n":"喇叭芽"},"70":{"n":"口呆花"},"71":{"n":"大食花"},"72":{"n":"玛瑙水母"},"73":{"n":"毒刺水母"},"74":{"n":"小拳石"},"75":{"n":"隆隆石"},"76":{"n":"隆隆岩"},"77":{"n":"小火马"},"78":{"n":"烈焰马"},"79":{"n":"呆呆兽"},"80":{"n":"呆壳兽"},"81":{"n":"小磁怪"},"82":{"n":"三合一磁怪"},"83":{"n":"大葱鸭"},"84":{"n":"嘟嘟"},"85":{"n":"嘟嘟利"},"86":{"n":"小海狮"},"87":{"n":"白海狮"},"88":{"n":"臭泥"},"89":{"n":"臭臭泥"},"90":{"n":"大舌贝"},"91":{"n":"刺甲贝"},"92":{"n":"鬼斯"},"93":{"n":"鬼斯通"},"94":{"n":"耿鬼"},"95":{"n":"大岩蛇"},"96":{"n":"催眠貘"},"97":{"n":"引梦貘人"},"98":{"n":"大钳蟹"},"99":{"n":"巨钳蟹"},"100":{"n":"霹雳电球"},"101":{"n":"顽皮雷弹"},"102":{"n":"蛋蛋"},"103":{"n":"椰蛋树"},"104":{"n":"卡拉卡拉"},"105":{"n":"嘎啦嘎啦"},"106":{"n":"飞腿郎"},"107":{"n":"快拳郎"},"108":{"n":"大舌头"},"109":{"n":"瓦斯弹"},"110":{"n":"双弹瓦斯"},"111":{"n":"独角犀牛"},"112":{"n":"钻角犀兽"},"113":{"n":"吉利蛋"},"114":{"n":"蔓藤怪"},"115":{"n":"袋兽"},"116":{"n":"墨海马"},"117":{"n":"海刺龙"},"118":{"n":"角金鱼"},"119":{"n":"金鱼王"},"120":{"n":"海星星"},"121":{"n":"宝石海星"},"122":{"n":"魔墙人偶"},"123":{"n":"飞天螳螂"},"124":{"n":"迷唇姐"},"125":{"n":"电击兽"},"126":{"n":"鸭嘴火兽"},"127":{"n":"凯罗斯"},"128":{"n":"肯泰罗"},"129":{"n":"鲤鱼王"},"130":{"n":"暴鲤龙"},"131":{"n":"拉普拉斯"},"132":{"n":"百变怪"},"133":{"n":"伊布"},"134":{"n":"水伊布"},"135":{"n":"雷伊布"},"136":{"n":"火伊布"},"137":{"n":"多边兽"},"138":{"n":"菊石兽"},"139":{"n":"多刺菊石兽"},"140":{"n":"化石盔"},"141":{"n":"镰刀盔"},"142":{"n":"化石翼龙"},"143":{"n":"卡比兽"},"144":{"n":"急冻鸟"},"145":{"n":"闪电鸟"},"146":{"n":"火焰鸟"},"147":{"n":"迷你龙"},"148":{"n":"哈克龙"},"149":{"n":"快龙"},"150":{"n":"超梦"},"151":{"n":"梦幻"},"152":{"n":"菊草叶"},"153":{"n":"月桂叶"},"154":{"n":"大竺葵"},"155":{"n":"火球鼠"},"156":{"n":"火岩鼠"},"157":{"n":"火暴兽"},"158":{"n":"小锯鳄"},"159":{"n":"蓝鳄"},"160":{"n":"大力鳄"},"161":{"n":"尾立"},"162":{"n":"大尾立"},"163":{"n":"咕咕"},"164":{"n":"猫头夜鹰"},"165":{"n":"芭瓢虫"},"166":{"n":"安瓢虫"},"167":{"n":"圆丝蛛"},"168":{"n":"阿利多斯"},"169":{"n":"叉字蝠"},"170":{"n":"灯笼鱼"},"171":{"n":"电灯怪"},"172":{"n":"皮丘"},"173":{"n":"皮宝宝"},"174":{"n":"宝宝丁"},"175":{"n":"波克比"},"176":{"n":"波克基古"},"177":{"n":"天然雀"},"178":{"n":"天然鸟"},"179":{"n":"咩利羊"},"180":{"n":"茸茸羊"},"181":{"n":"电龙"},"182":{"n":"美丽花"},"183":{"n":"玛力露"},"184":{"n":"玛力露丽"},"185":{"n":"树才怪"},"186":{"n":"蚊香蛙皇"},"187":{"n":"毽子草"},"188":{"n":"毽子花"},"189":{"n":"毽子棉"},"190":{"n":"长尾怪手"},"191":{"n":"向日种子"},"192":{"n":"向日花怪"},"193":{"n":"蜻蜻蜓"},"194":{"n":"乌波"},"195":{"n":"沼王"},"196":{"n":"太阳伊布"},"197":{"n":"月亮伊布"},"198":{"n":"黑暗鸦"},"199":{"n":"呆呆王"},"200":{"n":"梦妖"},"201":{"n":"未知图腾 A"},"202":{"n":"果然翁"},"203":{"n":"麒麟奇"},"204":{"n":"榛果球"},"205":{"n":"佛烈托斯"},"206":{"n":"土龙弟弟"},"207":{"n":"天蝎"},"208":{"n":"大钢蛇"},"209":{"n":"布鲁"},"210":{"n":"布鲁皇"},"211":{"n":"千针鱼"},"212":{"n":"巨钳螳螂"},"213":{"n":"壶壶"},"214":{"n":"赫拉克罗斯"},"215":{"n":"狃拉"},"216":{"n":"熊宝宝"},"217":{"n":"圈圈熊"},"218":{"n":"熔岩虫"},"219":{"n":"熔岩蜗牛"},"220":{"n":"小山猪"},"221":{"n":"长毛猪"},"222":{"n":"太阳珊瑚"},"223":{"n":"铁炮鱼"},"224":{"n":"章鱼桶"},"225":{"n":"信使鸟"},"226":{"n":"巨翅飞鱼"},"227":{"n":"盔甲鸟"},"228":{"n":"戴鲁比"},"229":{"n":"黑鲁加"},"230":{"n":"刺龙王"},"231":{"n":"小小象"},"232":{"n":"顿甲"},"233":{"n":"多边兽２型"},"234":{"n":"惊角鹿"},"235":{"n":"图图犬"},"236":{"n":"无畏小子"},"237":{"n":"战舞郎"},"238":{"n":"迷唇娃"},"239":{"n":"电击怪"},"240":{"n":"鸭嘴宝宝"},"241":{"n":"大奶罐"},"242":{"n":"幸福蛋"},"243":{"n":"雷公"},"244":{"n":"炎帝"},"245":{"n":"水君"},"246":{"n":"幼基拉斯"},"247":{"n":"沙基拉斯"},"248":{"n":"班基拉斯"},"249":{"n":"洛奇亚"},"250":{"n":"凤王"},"251":{"n":"时拉比"},"252":{"n":"木守宫"},"253":{"n":"森林蜥蜴"},"254":{"n":"蜥蜴王"},"255":{"n":"火稚鸡"},"256":{"n":"力壮鸡"},"257":{"n":"火焰鸡"},"258":{"n":"水跃鱼"},"259":{"n":"沼跃鱼"},"260":{"n":"巨沼怪"},"261":{"n":"土狼犬"},"262":{"n":"大狼犬"},"263":{"n":"蛇纹熊"},"264":{"n":"直冲熊"},"265":{"n":"刺尾虫"},"266":{"n":"甲壳茧"},"267":{"n":"狩猎凤蝶"},"268":{"n":"盾甲茧"},"269":{"n":"毒粉蛾"},"270":{"n":"莲叶童子"},"271":{"n":"莲帽小童"},"272":{"n":"乐天河童"},"273":{"n":"橡实果"},"274":{"n":"长鼻叶"},"275":{"n":"狡猾天狗"},"276":{"n":"傲骨燕"},"277":{"n":"大王燕"},"278":{"n":"长翅鸥"},"279":{"n":"大嘴鸥"},"280":{"n":"拉鲁拉丝"},"281":{"n":"奇鲁莉安"},"282":{"n":"沙奈朵"},"283":{"n":"溜溜糖球"},"284":{"n":"雨翅蛾"},"285":{"n":"蘑蘑菇"},"286":{"n":"斗笠菇"},"287":{"n":"懒人獭"},"288":{"n":"过动猿"},"289":{"n":"请假王"},"290":{"n":"土居忍士"},"291":{"n":"铁面忍者"},"292":{"n":"脱壳忍者"},"293":{"n":"咕妞妞"},"294":{"n":"吼爆弹"},"295":{"n":"爆音怪"},"296":{"n":"幕下力士"},"297":{"n":"铁掌力士"},"298":{"n":"露力丽"},"299":{"n":"朝北鼻"},"300":{"n":"向尾喵"},"301":{"n":"优雅猫"},"302":{"n":"勾魂眼"},"303":{"n":"大嘴娃"},"304":{"n":"可可多拉"},"305":{"n":"可多拉"},"306":{"n":"波士可多拉"},"307":{"n":"玛沙那"},"308":{"n":"恰雷姆"},"309":{"n":"落雷兽"},"310":{"n":"雷电兽"},"311":{"n":"正电拍拍"},"312":{"n":"負电拍拍"},"313":{"n":"电萤虫"},"314":{"n":"甜甜萤"},"315":{"n":"毒蔷薇"},"316":{"n":"溶食兽"},"317":{"n":"吞食兽"},"318":{"n":"利牙鱼"},"319":{"n":"巨牙鲨"},"320":{"n":"吼吼鲸"},"321":{"n":"吼鲸王"},"322":{"n":"呆火驼"},"323":{"n":"喷火驼"},"324":{"n":"煤炭龟"},"325":{"n":"跳跳猪"},"326":{"n":"噗噗猪"},"327":{"n":"晃晃斑"},"328":{"n":"大颚蚁"},"329":{"n":"超音波幼虫"},"330":{"n":"沙漠蜻蜓"},"331":{"n":"刺球仙人掌"},"332":{"n":"梦歌仙人掌"},"333":{"n":"青绵鸟"},"334":{"n":"七夕青鸟"},"335":{"n":"猫鼬斩"},"336":{"n":"饭匙蛇"},"337":{"n":"月石"},"338":{"n":"太阳岩"},"339":{"n":"泥泥鳅"},"340":{"n":"鲶鱼王"},"341":{"n":"龙虾小兵"},"342":{"n":"铁螯龙虾"},"343":{"n":"天秤偶"},"344":{"n":"念力土偶"},"345":{"n":"触手百合"},"346":{"n":"摇篮百合"},"347":{"n":"太古羽虫"},"348":{"n":"太古盔甲"},"349":{"n":"丑丑鱼"},"350":{"n":"美纳斯"},"351":{"n":"飘浮泡泡"},"352":{"n":"变隐龙"},"353":{"n":"怨影娃娃"},"354":{"n":"诅咒娃娃"},"355":{"n":"夜巡灵"},"356":{"n":"彷徨夜灵"},"357":{"n":"热带龙"},"358":{"n":"风铃铃"},"359":{"n":"阿勃梭鲁"},"360":{"n":"小果然"},"361":{"n":"雪童子"},"362":{"n":"冰鬼护"},"363":{"n":"海豹球"},"364":{"n":"海魔狮"},"365":{"n":"帝牙海狮"},"366":{"n":"珍珠贝"},"367":{"n":"猎斑鱼"},"368":{"n":"樱花鱼"},"369":{"n":"古空棘鱼"},"370":{"n":"爱心鱼"},"371":{"n":"宝贝龙"},"372":{"n":"甲壳龙"},"373":{"n":"暴飞龙"},"374":{"n":"铁哑铃"},"375":{"n":"金属怪"},"376":{"n":"巨金怪"},"377":{"n":"雷吉洛克"},"378":{"n":"雷吉艾斯"},"379":{"n":"雷吉斯奇鲁"},"380":{"n":"拉帝亚斯"},"381":{"n":"拉帝欧斯"},"382":{"n":"盖欧卡"},"383":{"n":"固拉多"},"384":{"n":"烈空坐"},"385":{"n":"基拉祈"},"386":{"n":"代欧奇希斯"},"387":{"n":"草苗龟"},"388":{"n":"树林龟"},"389":{"n":"土台龟"},"390":{"n":"小火焰猴"},"391":{"n":"猛火猴"},"392":{"n":"烈焰猴"},"393":{"n":"波加曼"},"394":{"n":"波皇子"},"395":{"n":"帝王拿波"},"396":{"n":"姆克儿"},"397":{"n":"姆克鸟"},"398":{"n":"姆克鹰"},"399":{"n":"大牙狸"},"400":{"n":"大尾狸"},"401":{"n":"圆法师"},"402":{"n":"音箱蟀"},"403":{"n":"小猫怪"},"404":{"n":"勒克猫"},"405":{"n":"伦琴猫"},"406":{"n":"含羞苞"},"407":{"n":"罗丝雷朵"},"408":{"n":"头盖龙"},"409":{"n":"战槌龙"},"410":{"n":"盾甲龙"},"411":{"n":"护城龙"},"412":{"n":"结草儿"},"413":{"n":"结草贵妇"},"414":{"n":"绅士蛾"},"415":{"n":"三蜜蜂"},"416":{"n":"蜂女王"},"417":{"n":"帕奇利兹"},"418":{"n":"泳圈鼬"},"419":{"n":"浮潜鼬"},"420":{"n":"樱花宝"},"421":{"n":"樱花儿"},"422":{"n":"无壳海兔"},"423":{"n":"海兔兽"},"424":{"n":"双尾怪手"},"425":{"n":"飘飘球"},"426":{"n":"随风球"},"427":{"n":"卷卷耳"},"428":{"n":"长耳兔"},"429":{"n":"梦妖魔"},"430":{"n":"乌鸦头头"},"431":{"n":"魅力喵"},"432":{"n":"东施喵"},"433":{"n":"铃铛响"},"434":{"n":"臭鼬噗"},"435":{"n":"坦克臭鼬"},"436":{"n":"铜镜怪"},"437":{"n":"青铜钟"},"438":{"n":"盆才怪"},"439":{"n":"魔尼尼"},"440":{"n":"小福蛋"},"441":{"n":"聒噪鸟"},"442":{"n":"花岩怪"},"443":{"n":"圆陆鲨"},"444":{"n":"尖牙陆鲨"},"445":{"n":"烈咬陆鲨"},"446":{"n":"小卡比兽"},"447":{"n":"利欧路"},"448":{"n":"路卡利欧"},"449":{"n":"沙河马"},"450":{"n":"河马兽"},"451":{"n":"钳尾蝎"},"452":{"n":"龙王蝎"},"453":{"n":"不良蛙"},"454":{"n":"毒骷蛙"},"455":{"n":"尖牙笼"},"456":{"n":"荧光鱼"},"457":{"n":"霓虹鱼"},"458":{"n":"小球飞鱼"},"459":{"n":"雪笠怪"},"460":{"n":"暴雪王"},"461":{"n":"玛狃拉"},"462":{"n":"自爆磁怪"},"463":{"n":"大舌舔"},"464":{"n":"超甲狂犀"},"465":{"n":"巨蔓藤"},"466":{"n":"电击魔兽"},"467":{"n":"鸭嘴炎兽"},"468":{"n":"波克基斯"},"469":{"n":"远古巨蜓"},"470":{"n":"叶伊布"},"471":{"n":"冰伊布"},"472":{"n":"天蝎王"},"473":{"n":"象牙猪"},"474":{"n":"多边兽乙型"},"475":{"n":"艾路雷朵"},"476":{"n":"大朝北鼻"},"477":{"n":"黑夜魔灵"},"478":{"n":"雪妖女"},"479":{"n":"洛托姆"},"480":{"n":"由克希"},"481":{"n":"艾姆利多"},"482":{"n":"亚克诺姆"},"483":{"n":"帝牙卢卡"},"484":{"n":"帕路奇亚"},"485":{"n":"席多蓝恩"},"486":{"n":"雷吉奇卡斯"},"487":{"n":"骑拉帝纳"},"488":{"n":"克雷色利亚"},"489":{"n":"霏欧纳"},"490":{"n":"玛纳霏"},"491":{"n":"达克莱伊"},"492":{"n":"谢米"},"493":{"n":"阿尔宙斯"},"494":{"n":"比克提尼"},"495":{"n":"藤藤蛇"},"496":{"n":"青藤蛇"},"497":{"n":"君主蛇"},"498":{"n":"暖暖猪"},"499":{"n":"炒炒猪"},"500":{"n":"炎武王"},"501":{"n":"水水獭"},"502":{"n":"双刃丸"},"503":{"n":"大剑鬼"},"504":{"n":"探探鼠"},"505":{"n":"步哨鼠"},"506":{"n":"小约克"},"507":{"n":"哈约克"},"508":{"n":"长毛狗"},"509":{"n":"扒手猫"},"510":{"n":"酷豹"},"511":{"n":"花椰猴"},"512":{"n":"花椰猿"},"513":{"n":"爆香猴"},"514":{"n":"爆香猿"},"515":{"n":"冷水猴"},"516":{"n":"冷水猿"},"517":{"n":"食梦梦"},"518":{"n":"梦梦蚀"},"519":{"n":"豆豆鸽"},"520":{"n":"咕咕鸽"},"521":{"n":"高傲雉鸡"},"522":{"n":"斑斑马"},"523":{"n":"雷电斑马"},"524":{"n":"石丸子"},"525":{"n":"地幔岩"},"526":{"n":"庞岩怪"},"527":{"n":"滚滚蝙蝠"},"528":{"n":"心蝙蝠"},"529":{"n":"螺钉地鼠"},"530":{"n":"龙头地鼠"},"531":{"n":"差不多娃娃"},"532":{"n":"搬运小匠"},"533":{"n":"铁骨土人"},"534":{"n":"修建老匠"},"535":{"n":"圆蝌蚪"},"536":{"n":"蓝蟾蜍"},"537":{"n":"蟾蜍王"},"538":{"n":"投摔鬼"},"539":{"n":"打击鬼"},"540":{"n":"虫宝包"},"541":{"n":"宝包茧"},"542":{"n":"保姆虫"},"543":{"n":"百足蜈蚣"},"544":{"n":"车轮球"},"545":{"n":"蜈蚣王"},"546":{"n":"木棉球"},"547":{"n":"风妖精"},"548":{"n":"百合根娃娃"},"549":{"n":"裙儿小姐"},"550":{"n":"野蛮鲈鱼"},"551":{"n":"黑眼鳄"},"552":{"n":"混混鳄"},"553":{"n":"流氓鳄"},"554":{"n":"火红不倒翁"},"555":{"n":"达摩狒狒"},"556":{"n":"沙铃仙人掌"},"557":{"n":"石居蟹"},"558":{"n":"岩殿居蟹"},"559":{"n":"滑滑小子"},"560":{"n":"头巾混混"},"561":{"n":"象征鸟"},"562":{"n":"哭哭面具"},"563":{"n":"迭失棺"},"564":{"n":"原盖海龟"},"565":{"n":"肋骨海龟"},"566":{"n":"始祖小鸟"},"567":{"n":"始祖大鸟"},"568":{"n":"破破袋"},"569":{"n":"灰尘山"},"570":{"n":"索罗亚"},"571":{"n":"索罗亚克"},"572":{"n":"泡沫栗鼠"},"573":{"n":"奇诺栗鼠"},"574":{"n":"哥德宝宝"},"575":{"n":"哥德小童"},"576":{"n":"哥德小姐"},"577":{"n":"单卵细胞球"},"578":{"n":"双卵细胞球"},"579":{"n":"人造细胞卵"},"580":{"n":"鸭宝宝"},"581":{"n":"舞天鹅"},"582":{"n":"迷你冰"},"583":{"n":"多多冰"},"584":{"n":"双倍多多冰"},"585":{"n":"四季鹿"},"586":{"n":"萌芽鹿"},"587":{"n":"电飞鼠"},"588":{"n":"盖盖虫"},"589":{"n":"骑士蜗牛"},"590":{"n":"哎呀球菇"},"591":{"n":"败露球菇"},"592":{"n":"轻飘飘"},"593":{"n":"胖嘟嘟"},"594":{"n":"保姆曼波"},"595":{"n":"电电虫"},"596":{"n":"电蜘蛛"},"597":{"n":"种子铁球"},"598":{"n":"坚果哑铃"},"599":{"n":"齿轮儿"},"600":{"n":"齿轮组"},"601":{"n":"齿轮怪"},"602":{"n":"麻麻小鱼"},"603":{"n":"麻麻鳗"},"604":{"n":"麻麻鳗鱼王"},"605":{"n":"小灰怪"},"606":{"n":"大宇怪"},"607":{"n":"烛光灵"},"608":{"n":"灯火幽灵"},"609":{"n":"水晶灯火灵"},"610":{"n":"牙牙"},"611":{"n":"斧牙龙"},"612":{"n":"双斧战龙"},"613":{"n":"喷嚏熊"},"614":{"n":"冻原熊"},"615":{"n":"几何雪花"},"616":{"n":"小嘴蜗"},"617":{"n":"敏捷虫"},"618":{"n":"泥巴鱼"},"619":{"n":"功夫鼬"},"620":{"n":"师父鼬"},"621":{"n":"赤面龙"},"622":{"n":"泥偶小人"},"623":{"n":"泥偶巨人"},"624":{"n":"驹刀小兵"},"625":{"n":"劈斩司令"},"626":{"n":"爆炸头水牛"},"627":{"n":"毛头小鹰"},"628":{"n":"勇士雄鹰"},"629":{"n":"秃鹰丫头"},"630":{"n":"秃鹰娜"},"631":{"n":"熔蚁兽"},"632":{"n":"铁蚁"},"633":{"n":"单首龙"},"634":{"n":"双首暴龙"},"635":{"n":"三首恶龙"},"636":{"n":"燃烧虫"},"637":{"n":"火神蛾"},"638":{"n":"勾帕路翁"},"639":{"n":"代拉基翁"},"640":{"n":"毕力吉翁"},"641":{"n":"龙卷云"},"642":{"n":"雷电云"},"643":{"n":"莱希拉姆"},"644":{"n":"捷克罗姆"},"645":{"n":"土地云"},"646":{"n":"酋雷姆"},"647":{"n":"凯路迪欧"},"648":{"n":"美洛耶塔"},"649":{"n":"盖诺赛克特"},"650":{"n":"哈力栗"},"651":{"n":"胖胖哈力"},"652":{"n":"布里卡隆"},"653":{"n":"火狐狸"},"654":{"n":"长尾火狐"},"655":{"n":"妖火红狐"},"656":{"n":"呱呱泡蛙"},"657":{"n":"呱头蛙"},"658":{"n":"甲贺忍蛙"},"659":{"n":"掘掘兔"},"660":{"n":"掘地兔"},"661":{"n":"小箭雀"},"662":{"n":"火箭雀"},"663":{"n":"烈箭鹰"},"664":{"n":"粉蝶虫"},"665":{"n":"粉蝶蛹"},"666":{"n":"彩粉蝶"},"667":{"n":"小狮狮"},"668":{"n":"火炎狮"},"669":{"n":"花蓓蓓"},"670":{"n":"花叶蒂"},"671":{"n":"花洁夫人"},"672":{"n":"坐骑小羊"},"673":{"n":"坐骑山羊"},"674":{"n":"顽皮熊猫"},"675":{"n":"霸道熊猫"},"676":{"n":"多丽米亚"},"677":{"n":"妙喵"},"678":{"n":"超能妙喵"},"679":{"n":"独剑鞘"},"680":{"n":"双剑鞘"},"681":{"n":"坚盾剑怪"},"682":{"n":"粉香香"},"683":{"n":"芳香精"},"684":{"n":"绵绵泡芙"},"685":{"n":"胖甜妮"},"686":{"n":"好啦鱿"},"687":{"n":"乌贼王"},"688":{"n":"龟脚脚"},"689":{"n":"龟足巨铠"},"690":{"n":"垃垃藻"},"691":{"n":"毒藻龙"},"692":{"n":"铁臂枪虾"},"693":{"n":"钢炮臂虾"},"694":{"n":"伞电蜥"},"695":{"n":"光电伞蜥"},"696":{"n":"宝宝暴龙"},"697":{"n":"怪颚龙"},"698":{"n":"冰雪龙"},"699":{"n":"冰雪巨龙"},"700":{"n":"仙子伊布"},"701":{"n":"摔角鹰人"},"702":{"n":"咚咚鼠"},"703":{"n":"小碎钻"},"704":{"n":"黏黏宝"},"705":{"n":"黏美儿"},"706":{"n":"黏美龙"},"707":{"n":"钥圈儿"},"708":{"n":"小木灵"},"709":{"n":"朽木妖"},"710":{"n":"南瓜精"},"711":{"n":"南瓜怪人"},"712":{"n":"冰宝"},"713":{"n":"冰岩怪"},"714":{"n":"嗡蝠"},"715":{"n":"音波龙"},"716":{"n":"哲尔尼亚斯"},"717":{"n":"伊裴尔塔尔"},"718":{"n":"基格尔德"},"719":{"n":"蒂安希"},"720":{"n":"胡帕"},"721":{"n":"波尔凯尼恩"},"17201":{"n":"皮丘 (Troizépi)"},"20101":{"n":"未知图腾 B"},"20102":{"n":"未知图腾 C"},"20103":{"n":"未知图腾 D"},"20104":{"n":"未知图腾 E"},"20105":{"n":"未知图腾 F"},"20106":{"n":"未知图腾 G"},"20107":{"n":"未知图腾 H"},"20108":{"n":"未知图腾 I"},"20109":{"n":"未知图腾 J"},"20110":{"n":"未知图腾 K"},"20111":{"n":"未知图腾 L"},"20112":{"n":"未知图腾 M"},"20113":{"n":"未知图腾 N"},"20114":{"n":"未知图腾 O"},"20115":{"n":"未知图腾 P"},"20116":{"n":"未知图腾 Q"},"20117":{"n":"未知图腾 R"},"20118":{"n":"未知图腾 S"},"20119":{"n":"未知图腾 T"},"20120":{"n":"未知图腾 U"},"20121":{"n":"未知图腾 V"},"20122":{"n":"未知图腾 W"},"20123":{"n":"未知图腾 X"},"20124":{"n":"未知图腾 Y"},"20125":{"n":"未知图腾 Z"},"20126":{"n":"未知图腾 !"},"20127":{"n":"未知图腾 ?"},"35101":{"n":"飘浮泡泡 (太阳的样子)"},"35102":{"n":"飘浮泡泡 (雨水的样子)"},"35103":{"n":"飘浮泡泡 (雪云的样子)"},"38601":{"n":"代欧奇希斯 (攻击形态)"},"38602":{"n":"代欧奇希斯 (防御形态)"},"38603":{"n":"代欧奇希斯 (速度形态)"},"41201":{"n":"结草儿 (砂土蓑衣)"},"41202":{"n":"结草儿 (垃圾蓑衣)"},"41301":{"n":"结草贵妇 (砂土蓑衣)"},"41302":{"n":"结草贵妇 (垃圾蓑衣)"},"42101":{"n":"樱花儿 (晴天形态)"},"42201":{"n":"无壳海兔 (东海)"},"42301":{"n":"海兔兽 (东海)"},"47901":{"n":"洛托姆 (加热形态)"},"47902":{"n":"洛托姆 (清洗形态)"},"47903":{"n":"洛托姆 (结冰形态)"},"47904":{"n":"洛托姆 (旋转形态)"},"47905":{"n":"洛托姆 (切割形态)"},"48701":{"n":"骑拉帝纳 (起源形态)"},"49201":{"n":"谢米 (天空形态)"},"49301":{"n":"阿尔宙斯 (火)"},"49302":{"n":"阿尔宙斯 (水)"},"49303":{"n":"阿尔宙斯 (草)"},"49304":{"n":"阿尔宙斯 (电)"},"49305":{"n":"阿尔宙斯 (冰)"},"49306":{"n":"阿尔宙斯 (格斗)"},"49307":{"n":"阿尔宙斯 (毒)"},"49308":{"n":"阿尔宙斯 (地面)"},"49309":{"n":"阿尔宙斯 (飞行)"},"49310":{"n":"阿尔宙斯 (超能力)"},"49311":{"n":"阿尔宙斯 (虫)"},"49312":{"n":"阿尔宙斯 (岩石)"},"49313":{"n":"阿尔宙斯 (幽灵)"},"49314":{"n":"阿尔宙斯 (龙)"},"49315":{"n":"阿尔宙斯 (恶)"},"49316":{"n":"阿尔宙斯 (钢)"},"52101":{"n":"高傲雉鸡 (雌性的样子)"},"55001":{"n":"野蛮鲈鱼 (蓝条纹的样子)"},"55501":{"n":"达摩狒狒 (达摩模式)"},"58501":{"n":"四季鹿 (夏天的样子)"},"58502":{"n":"四季鹿 (秋天的样子)"},"58503":{"n":"四季鹿 (冬天的样子)"},"58601":{"n":"萌芽鹿 (夏天的样子)"},"58602":{"n":"萌芽鹿 (秋天的样子)"},"58603":{"n":"萌芽鹿 (冬天的样子)"},"59201":{"n":"轻飘飘 (雌性的样子)"},"59301":{"n":"胖嘟嘟 (雌性的样子)"},"64101":{"n":"龙卷云 (灵兽形态)"},"64201":{"n":"雷电云 (灵兽形态)"},"64501":{"n":"土地云 (灵兽形态)"},"64601":{"n":"暗黑酋雷姆"},"64602":{"n":"焰白酋雷姆"},"64801":{"n":"美洛耶塔 (舞步形态)"},"64901":{"n":"盖诺赛克特 (水流卡带)"},"64902":{"n":"盖诺赛克特 (闪电卡带)"},"64903":{"n":"盖诺赛克特 (火焰卡带)"},"64904":{"n":"盖诺赛克特 (冰冻卡带)"},"66601":{"n":"彩粉蝶 (群岛花纹)"},"66602":{"n":"彩粉蝶 (大陆花纹)"},"66603":{"n":"彩粉蝶 (高雅花纹)"},"66604":{"n":"彩粉蝶 (幻彩花纹)"},"66605":{"n":"彩粉蝶 (庭园花纹)"},"66606":{"n":"彩粉蝶 (荒野花纹)"},"66607":{"n":"彩粉蝶 (冰雪花纹)"},"66608":{"n":"彩粉蝶 (热带雨林花纹)"},"66609":{"n":"彩粉蝶 (大海花纹)"},"66610":{"n":"彩粉蝶 (摩登花纹)"},"66611":{"n":"彩粉蝶 (骤雨花纹)"},"66612":{"n":"彩粉蝶 (大洋花纹)"},"66613":{"n":"彩粉蝶 (球球花纹)"},"66614":{"n":"彩粉蝶 (雪国花纹)"},"66615":{"n":"彩粉蝶 (大河花纹)"},"66616":{"n":"彩粉蝶 (沙尘花纹)"},"66617":{"n":"彩粉蝶 (热带草原花纹)"},"66618":{"n":"彩粉蝶 (太阳花纹)"},"66619":{"n":"彩粉蝶 (雪原花纹)"},"66801":{"n":"火炎狮 (雌性的样子)"},"66901":{"n":"花蓓蓓 (黄花)"},"66902":{"n":"花蓓蓓 (橙花)"},"66903":{"n":"花蓓蓓 (蓝花)"},"66904":{"n":"花蓓蓓 (白花)"},"67001":{"n":"花叶蒂 (黄花)"},"67002":{"n":"花叶蒂 (橙花)"},"67003":{"n":"花叶蒂 (蓝花)"},"67004":{"n":"花叶蒂 (白花)"},"67101":{"n":"花洁夫人 (黄花)"},"67102":{"n":"花洁夫人 (橙花)"},"67103":{"n":"花洁夫人 (蓝花)"},"67104":{"n":"花洁夫人 (白花)"},"67601":{"n":"多丽米亚 (心形造型)"},"67602":{"n":"多丽米亚 (星形造型)"},"67603":{"n":"多丽米亚 (菱形造型)"},"67604":{"n":"多丽米亚 (淑女造型)"},"67605":{"n":"多丽米亚 (贵妇造型)"},"67606":{"n":"多丽米亚 (绅士造型)"},"67607":{"n":"多丽米亚 (女王造型)"},"67608":{"n":"多丽米亚 (歌舞伎造型)"},"67609":{"n":"多丽米亚 (国王造型)"},"67801":{"n":"超能妙喵 (雌性的样子)"},"68101":{"n":"坚盾剑怪 (刀剑形态)"},"70031":{"n":"超级妙蛙花"},"70061":{"n":"超级喷火龙X"},"70062":{"n":"超级喷火龙Y"},"70091":{"n":"超级水箭龟"},"70151":{"n":"超级大针蜂"},"70181":{"n":"超级大比鸟"},"70651":{"n":"超级胡地"},"70801":{"n":"超级呆壳兽"},"70941":{"n":"超级耿鬼"},"71001":{"n":"南瓜精 (小尺寸)"},"71002":{"n":"南瓜精 (大尺寸)"},"71003":{"n":"南瓜精 (特大尺寸)"},"71101":{"n":"南瓜怪人 (小尺寸)"},"71102":{"n":"南瓜怪人 (大尺寸)"},"71103":{"n":"南瓜怪人 (特大尺寸)"},"71151":{"n":"超级袋兽"},"71271":{"n":"超级凯罗斯"},"71301":{"n":"超级暴鲤龙"},"71421":{"n":"超级化石翼龙"},"71501":{"n":"超级超梦X"},"71502":{"n":"超级超梦Y"},"71811":{"n":"超级电龙"},"72001":{"n":"解放胡帕"},"72081":{"n":"超级大钢蛇"},"72121":{"n":"超级巨钳螳螂"},"72141":{"n":"超级赫拉克罗斯"},"72291":{"n":"超级黑鲁加"},"72481":{"n":"超级班基拉斯"},"72541":{"n":"超级蜥蜴王"},"72571":{"n":"超级火焰鸡"},"72601":{"n":"超级巨沼怪"},"72821":{"n":"超级沙奈朵"},"73021":{"n":"超级勾魂眼"},"73031":{"n":"超级大嘴娃"},"73061":{"n":"超级波士可多拉"},"73081":{"n":"超级恰雷姆"},"73101":{"n":"超级雷电兽"},"73191":{"n":"超级巨牙鲨"},"73231":{"n":"超级喷火驼"},"73341":{"n":"超级七夕青鸟"},"73541":{"n":"超级诅咒娃娃"},"73591":{"n":"超级阿勃梭鲁"},"73621":{"n":"超级冰鬼护"},"73731":{"n":"超级暴飞龙"},"73761":{"n":"超级巨金怪"},"73801":{"n":"超级拉帝亚斯"},"73811":{"n":"超级拉帝欧斯"},"73821":{"n":"原始盖欧卡"},"73831":{"n":"原始固拉多"},"73841":{"n":"超级烈空坐"},"74281":{"n":"超级长耳兔"},"74451":{"n":"超级烈咬陆鲨"},"74481":{"n":"超级路卡利欧"},"74601":{"n":"超级暴雪王"},"74751":{"n":"超级艾路雷朵"},"75311":{"n":"超级差不多娃娃"},"77191":{"n":"超级蒂安希"},"90025":{"n":"皮卡丘"},"90225":{"n":"插画家皮卡丘"}};
  const st = document.createElement("style");
  st.setAttribute("data-pcp-v4-styles", "1");
  st.textContent = "/* Poke'Catch Planner v4.0.0 — Native-Grade Dark Design Tokens */\r\n:root {\r\n  --pcp-bg-base: #151a24;\r\n  --pcp-bg-canvas: #151a24;\r\n  --pcp-bg-card: #1c2333;\r\n  --pcp-bg-elev: #232c40;\r\n  --pcp-bg-elevated: #232c40;\r\n  --pcp-bg-hover: #2b364f;\r\n  --pcp-bg-hud: #151a24;\r\n  --pcp-bg-chip: rgba(255, 255, 255, 0.055);\r\n\r\n  --pcp-line-hair: rgba(255, 255, 255, 0.08);\r\n  --pcp-line-subtle: rgba(255, 255, 255, 0.10);\r\n  --pcp-line-strong: rgba(255, 255, 255, 0.18);\r\n  --pcp-line-accent: rgba(91, 124, 250, 0.55);\r\n\r\n  --pcp-text-primary: #eef2f9;\r\n  --pcp-text-secondary: #a9b4cc;\r\n  --pcp-text-muted: #76829e;\r\n\r\n  --pcp-accent: #5b7cfa;\r\n  --pcp-accent-blue: #38bdf8;\r\n  --pcp-accent-emerald: #34d399;\r\n  --pcp-accent-amber: #fbbf24;\r\n  --pcp-accent-red: #f87171;\r\n  --pcp-accent-purple: #c084fc;\r\n\r\n  --pcp-blue-ok: #38bdf8;\r\n  --pcp-yellow-warn: #facc15;\r\n  --pcp-red-urgent: #f87171;\r\n  --pcp-green-line: #34d399;\r\n  --pcp-shiny-gold: #fbbf24;\r\n\r\n  --pcp-radius-card: 11px;\r\n  --pcp-radius-slot: 8px;\r\n  --pcp-radius-pill: 999px;\r\n\r\n  --pcp-hud-h: 34px;\r\n  --pcp-pill-h: 30px;\r\n  --pcp-pad-card: 9px 11px;\r\n  --pcp-gap-dense: 6px;\r\n\r\n  --pcp-shadow-card: 0 4px 14px rgba(0, 0, 0, 0.28);\r\n  --pcp-shadow-float: 0 8px 24px rgba(0, 0, 0, 0.48);\r\n\r\n  --pcp-font-sans: system-ui, -apple-system, \"Segoe UI\", \"PingFang SC\", \"Hiragino Sans GB\", \"Microsoft YaHei\", sans-serif;\r\n  --pcp-num-feature: \"tnum\" 1, \"lnum\" 1;\r\n}\r\n\r\n@media (max-width: 640px) {\r\n  :root {\r\n    --pcp-hud-h: 32px;\r\n    --pcp-pill-h: 28px;\r\n    --pcp-pad-card: 7px 9px;\r\n    --pcp-gap-dense: 5px;\r\n    --pcp-radius-card: 10px;\r\n  }\r\n}\r\n\n/* Poke'Catch Planner v4.0.0 — Fixed-Height Single-Line HUD, Sprite Icons & Single-Ownership Native Cards */\r\n\r\n/* 1. Global Native Sprite Helper (CLS = 0, pixelated crisp rendering) */\r\n.pcp-mon-ic {\r\n  display: inline-flex;\r\n  align-items: center;\r\n  justify-content: center;\r\n  position: relative;\r\n  flex: 0 0 auto;\r\n  vertical-align: middle;\r\n  border-radius: 6px;\r\n  background: rgba(255, 255, 255, 0.04);\r\n  overflow: hidden;\r\n  box-sizing: border-box;\r\n}\r\n\r\n.pcp-mon-ic img {\r\n  display: block;\r\n  width: 100%;\r\n  height: 100%;\r\n  object-fit: contain;\r\n  image-rendering: pixelated;\r\n  image-rendering: crisp-edges;\r\n}\r\n\r\n.pcp-mon-ic.is-shiny {\r\n  box-shadow: inset 0 0 0 1px rgba(251, 191, 36, 0.45);\r\n  background: radial-gradient(circle at 50% 50%, rgba(251, 191, 36, 0.16), rgba(255, 255, 255, 0.02));\r\n}\r\n\r\n.pcp-mon-ic .pcp-sh-star {\r\n  position: absolute;\r\n  top: -1px;\r\n  right: 0;\r\n  font-size: 9px;\r\n  line-height: 1;\r\n  color: var(--pcp-accent-amber, #fbbf24);\r\n  pointer-events: none;\r\n  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.85);\r\n}\r\n\r\n.pcp-mon-chip {\r\n  display: inline-flex;\r\n  align-items: center;\r\n  gap: 4px;\r\n  padding: 2px 6px 2px 3px;\r\n  border-radius: 7px;\r\n  background: rgba(255, 255, 255, 0.05);\r\n  border: 1px solid var(--pcp-line-hair, rgba(255, 255, 255, 0.08));\r\n  color: var(--pcp-text-primary, #eef2f9);\r\n  font-size: 11.5px;\r\n  line-height: 1.2;\r\n  white-space: nowrap;\r\n  max-width: 100%;\r\n}\r\n\r\n.pcp-mon-chip.is-friend {\r\n  border-color: rgba(56, 189, 248, 0.38);\r\n  background: rgba(56, 189, 248, 0.09);\r\n}\r\n\r\n/* 2. Fixed-Height Single-Line Solid #151a24 HUD (ZERO 1-line/2-line jump, ZERO pointer lockout!) */\r\n.pcp-hud-root {\r\n  position: fixed;\r\n  left: 50%;\r\n  bottom: 8px;\r\n  transform: translateX(-50%);\r\n  height: var(--pcp-hud-h, 34px) !important;\r\n  min-height: var(--pcp-hud-h, 34px) !important;\r\n  max-height: var(--pcp-hud-h, 34px) !important;\r\n  max-width: min(96vw, 860px);\r\n  display: inline-flex;\r\n  align-items: center;\r\n  gap: 6px;\r\n  padding: 0 8px;\r\n  background: #151a24 !important;\r\n  color: var(--pcp-text-primary, #eef2f9);\r\n  border: 1px solid var(--pcp-line-strong, rgba(255, 255, 255, 0.16));\r\n  border-radius: var(--pcp-radius-pill, 999px);\r\n  box-shadow: var(--pcp-shadow-float, 0 8px 24px rgba(0, 0, 0, 0.48));\r\n  font-family: var(--pcp-font-sans);\r\n  font-size: 12px;\r\n  line-height: 1;\r\n  font-variant-numeric: tabular-nums;\r\n  white-space: nowrap;\r\n  overflow: hidden;\r\n  box-sizing: border-box;\r\n  opacity: 1 !important;\r\n  pointer-events: auto !important;\r\n  visibility: visible !important;\r\n  user-select: none;\r\n  z-index: 9990;\r\n}\r\n\r\n.pcp-hud-root.is-modal-behind {\r\n  /* Lowers below native open modals (#modal-root.open / #evt-pick.open) WITHOUT disabling pointer-events! */\r\n  z-index: 25;\r\n}\r\n\r\n.pcp-hud-root.is-hidden {\r\n  display: none !important;\r\n}\r\n\r\n.pcp-hud-root.is-mini {\r\n  height: var(--pcp-pill-h, 30px) !important;\r\n  min-height: var(--pcp-pill-h, 30px) !important;\r\n  max-height: var(--pcp-pill-h, 30px) !important;\r\n  padding: 0 10px;\r\n  cursor: pointer;\r\n}\r\n\r\n/* Traffic status lights on top single row: Red / Yellow / Blue */\r\n.pcp-hud-lights {\r\n  display: inline-flex;\r\n  align-items: center;\r\n  gap: 4px;\r\n  padding-right: 2px;\r\n  flex: 0 0 auto;\r\n}\r\n\r\n.pcp-light {\r\n  width: 7px;\r\n  height: 7px;\r\n  border-radius: 50%;\r\n  opacity: 0.24;\r\n  transition: opacity 0.15s ease, box-shadow 0.15s ease;\r\n}\r\n\r\n.pcp-light.red { background: var(--pcp-red-urgent, #f87171); }\r\n.pcp-light.yellow { background: var(--pcp-yellow-warn, #facc15); }\r\n.pcp-light.blue { background: var(--pcp-blue-ok, #38bdf8); }\r\n\r\n.pcp-light.on {\r\n  opacity: 1;\r\n  box-shadow: 0 0 6px currentColor;\r\n}\r\n\r\n.pcp-hud-summary {\r\n  flex: 1 1 auto;\r\n  min-width: 0;\r\n  overflow: hidden;\r\n  text-overflow: ellipsis;\r\n  white-space: nowrap;\r\n  font-weight: 600;\r\n  color: var(--pcp-text-primary, #eef2f9);\r\n  cursor: pointer;\r\n}\r\n\r\n.pcp-hud-summary .em {\r\n  color: var(--pcp-accent-emerald, #34d399);\r\n}\r\n\r\n.pcp-hud-summary .warn {\r\n  color: var(--pcp-accent-amber, #fbbf24);\r\n}\r\n\r\n.pcp-hud-ctrls {\r\n  display: inline-flex;\r\n  align-items: center;\r\n  gap: 3px;\r\n  flex: 0 0 auto;\r\n}\r\n\r\n.pcp-hud-btn {\r\n  appearance: none;\r\n  border: 1px solid var(--pcp-line-hair, rgba(255, 255, 255, 0.08));\r\n  background: rgba(255, 255, 255, 0.05);\r\n  color: var(--pcp-text-secondary, #a9b4cc);\r\n  border-radius: 999px;\r\n  height: 22px;\r\n  min-width: 22px;\r\n  padding: 0 6px;\r\n  font: 600 11px/1 var(--pcp-font-sans);\r\n  cursor: pointer;\r\n  display: inline-flex;\r\n  align-items: center;\r\n  justify-content: center;\r\n  pointer-events: auto !important;\r\n}\r\n\r\n.pcp-hud-btn:hover {\r\n  background: var(--pcp-bg-hover, #2b364f);\r\n  color: #fff;\r\n}\r\n\r\n.pcp-whatsnew-dot {\r\n  width: 7px;\r\n  height: 7px;\r\n  border-radius: 50%;\r\n  background: var(--pcp-accent-emerald, #34d399);\r\n  box-shadow: 0 0 6px rgba(52, 211, 153, 0.8);\r\n  display: inline-block;\r\n  cursor: pointer;\r\n  flex: 0 0 auto;\r\n}\r\n\r\n.pcp-whatsnew-pop {\r\n  position: fixed;\r\n  bottom: calc(var(--pcp-hud-h, 34px) + 14px);\r\n  left: 50%;\r\n  transform: translateX(-50%);\r\n  width: min(92vw, 340px);\r\n  background: #1c2333;\r\n  border: 1px solid var(--pcp-line-strong, rgba(255, 255, 255, 0.18));\r\n  border-radius: 10px;\r\n  padding: 9px 11px;\r\n  box-shadow: var(--pcp-shadow-float);\r\n  color: var(--pcp-text-primary);\r\n  font: 500 12px/1.45 var(--pcp-font-sans);\r\n  z-index: 9995;\r\n}\r\n\r\n/* 3. Sidebar Standalone HUD Toggle & Hi-Tech Group */\r\n#tabs > [data-pcp-hud] .pcp-hud-dot {\r\n  width: 7px;\r\n  height: 7px;\r\n  border-radius: 50%;\r\n  margin-left: auto;\r\n  background: var(--pcp-text-muted, #76829e);\r\n}\r\n\r\n#tabs > [data-pcp-hud].active .pcp-hud-dot {\r\n  background: var(--pcp-accent-emerald, #34d399);\r\n  box-shadow: 0 0 6px rgba(52, 211, 153, 0.7);\r\n}\r\n\r\n/*Viewport layout overrides when user toggles Phone / Tablet mode */\r\nhtml[data-pcp-scale] body {\r\n  zoom: var(--pcp-zoom, 1);\r\n}\r\n\r\n/* 4. Single-Ownership Native Embedded Card Slots (ZERO layout jump!) */\r\n.pcp-native-slot {\r\n  contain: layout style;\r\n  display: block;\r\n  box-sizing: border-box;\r\n  margin: 6px 0;\r\n  padding: var(--pcp-pad-card, 8px 10px);\r\n  background: var(--pcp-bg-card, #1c2333);\r\n  border: 1px solid var(--pcp-line-hair, rgba(255, 255, 255, 0.08));\r\n  border-radius: var(--pcp-radius-card, 11px);\r\n  color: var(--pcp-text-primary, #eef2f9);\r\n  font-family: var(--pcp-font-sans);\r\n  font-size: 12px;\r\n  line-height: 1.35;\r\n  font-variant-numeric: tabular-nums;\r\n}\r\n\r\n.pcp-native-slot.is-empty {\r\n  display: none !important;\r\n}\r\n\r\n.pcp-slot-head {\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: space-between;\r\n  gap: 8px;\r\n  min-height: 22px;\r\n}\r\n\r\n.pcp-slot-title {\r\n  font-weight: 700;\r\n  font-size: 12px;\r\n  color: var(--pcp-text-primary, #eef2f9);\r\n  display: inline-flex;\r\n  align-items: center;\r\n  gap: 5px;\r\n}\r\n\r\n.pcp-badge-em {\r\n  display: inline-flex;\r\n  align-items: center;\r\n  padding: 1px 6px;\r\n  border-radius: 999px;\r\n  font-size: 10.5px;\r\n  font-weight: 700;\r\n  background: rgba(52, 211, 153, 0.14);\r\n  color: var(--pcp-accent-emerald, #34d399);\r\n  border: 1px solid rgba(52, 211, 153, 0.32);\r\n}\r\n\r\n.pcp-badge-warn {\r\n  display: inline-flex;\r\n  align-items: center;\r\n  padding: 1px 6px;\r\n  border-radius: 999px;\r\n  font-size: 10.5px;\r\n  font-weight: 700;\r\n  background: rgba(251, 191, 36, 0.14);\r\n  color: var(--pcp-accent-amber, #fbbf24);\r\n  border: 1px solid rgba(251, 191, 36, 0.32);\r\n}\r\n\r\n.pcp-badge-rng {\r\n  display: inline-flex;\r\n  align-items: center;\r\n  padding: 1px 6px;\r\n  border-radius: 6px;\r\n  font-size: 10.5px;\r\n  font-weight: 600;\r\n  background: rgba(56, 189, 248, 0.11);\r\n  color: var(--pcp-accent-blue, #38bdf8);\r\n  border: 1px solid rgba(56, 189, 248, 0.25);\r\n}\r\n\r\n/* Horizontal Team Green-Line Strip (Excludes Carry/Driver!) */\r\n.pcp-team-green-grid {\r\n  display: grid;\r\n  grid-template-columns: repeat(auto-fit, minmax(112px, 1fr));\r\n  gap: 6px;\r\n  margin-top: 6px;\r\n}\r\n\r\n.pcp-green-cell {\r\n  display: flex;\r\n  align-items: center;\r\n  gap: 6px;\r\n  padding: 5px 7px;\r\n  background: var(--pcp-bg-base, #151a24);\r\n  border: 1px solid var(--pcp-line-hair, rgba(255, 255, 255, 0.08));\r\n  border-radius: 8px;\r\n  min-width: 0;\r\n}\r\n\r\n.pcp-green-cell.is-ready {\r\n  border-color: rgba(52, 211, 153, 0.45);\r\n  background: rgba(52, 211, 153, 0.08);\r\n}\r\n\r\n.pcp-green-meta {\r\n  min-width: 0;\r\n  flex: 1 1 auto;\r\n}\r\n\r\n.pcp-green-meta .l1 {\r\n  font-weight: 700;\r\n  font-size: 11.5px;\r\n  white-space: nowrap;\r\n  overflow: hidden;\r\n  text-overflow: ellipsis;\r\n}\r\n\r\n.pcp-green-meta .l2 {\r\n  font-size: 10.5px;\r\n  color: var(--pcp-text-secondary, #a9b4cc);\r\n  white-space: nowrap;\r\n  overflow: hidden;\r\n  text-overflow: ellipsis;\r\n}\r\n\r\n.pcp-relay-banner {\r\n  margin-top: 6px;\r\n  padding: 5px 8px;\r\n  border-radius: 8px;\r\n  background: rgba(251, 191, 36, 0.11);\r\n  border: 1px solid rgba(251, 191, 36, 0.35);\r\n  display: flex;\r\n  align-items: center;\r\n  flex-wrap: wrap;\r\n  gap: 6px;\r\n  font-size: 11.5px;\r\n}\r\n\r\n/* Adventure Bag-Adjacent Compact Green-Line Pill (ZERO vertical expansion!) */\r\n.pcp-adv-bag-pill {\r\n  position: relative;\r\n  display: inline-flex;\r\n  align-items: center;\r\n  gap: 5px;\r\n  height: 28px;\r\n  padding: 0 9px;\r\n  border-radius: 999px;\r\n  background: #151a24;\r\n  border: 1px solid var(--pcp-line-subtle, rgba(255, 255, 255, 0.12));\r\n  color: var(--pcp-text-primary, #eef2f9);\r\n  font: 600 11.5px/1 var(--pcp-font-sans);\r\n  cursor: pointer;\r\n  vertical-align: middle;\r\n}\r\n\r\n.pcp-adv-pop {\r\n  position: absolute;\r\n  bottom: 34px;\r\n  right: 0;\r\n  width: min(88vw, 290px);\r\n  padding: 8px 10px;\r\n  background: #1c2333;\r\n  border: 1px solid var(--pcp-line-strong);\r\n  border-radius: 10px;\r\n  box-shadow: var(--pcp-shadow-float);\r\n  z-index: 900;\r\n}\r\n\r\n/* Casino Auto Slot Turbo Bar */\r\n.pcp-slot-bar {\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: space-between;\r\n  flex-wrap: wrap;\r\n  gap: 6px;\r\n}\r\n\r\n.pcp-btn-primary {\r\n  appearance: none;\r\n  border: 1px solid rgba(52, 211, 153, 0.45);\r\n  background: linear-gradient(180deg, rgba(52, 211, 153, 0.24), rgba(16, 185, 129, 0.16));\r\n  color: #ecfdf5;\r\n  font: 700 11.5px/1 var(--pcp-font-sans);\r\n  padding: 6px 11px;\r\n  border-radius: 8px;\r\n  cursor: pointer;\r\n}\r\n\r\n.pcp-btn-primary.is-running {\r\n  border-color: rgba(248, 113, 113, 0.55);\r\n  background: rgba(248, 113, 113, 0.20);\r\n  color: #fee2e2;\r\n}\r\n\r\n.pcp-btn-ghost {\r\n  appearance: none;\r\n  border: 1px solid var(--pcp-line-subtle);\r\n  background: rgba(255, 255, 255, 0.05);\r\n  color: var(--pcp-text-secondary);\r\n  font: 600 11px/1 var(--pcp-font-sans);\r\n  padding: 5px 9px;\r\n  border-radius: 7px;\r\n  cursor: pointer;\r\n}\r\n\r\n/* Collapsed 已完成 (N) toggle */\r\n.pcp-done-toggle {\r\n  margin-top: 4px;\r\n  font-size: 11px;\r\n  color: var(--pcp-text-muted, #76829e);\r\n}\r\n\r\n.pcp-done-toggle > summary {\r\n  cursor: pointer;\r\n  list-style: none;\r\n  display: inline-flex;\r\n  align-items: center;\r\n  gap: 4px;\r\n  padding: 2px 7px;\r\n  border-radius: 999px;\r\n  background: rgba(255, 255, 255, 0.04);\r\n}\r\n\r\n/* Persistent Floating Legacy Frame */\r\n.pcp-legacy-modal {\r\n  position: fixed;\r\n  right: 12px;\r\n  bottom: 46px;\r\n  width: min(94vw, 560px);\r\n  height: min(78vh, 640px);\r\n  background: #151a24;\r\n  border: 1px solid var(--pcp-line-strong);\r\n  border-radius: 12px;\r\n  box-shadow: var(--pcp-shadow-float);\r\n  display: flex;\r\n  flex-direction: column;\r\n  overflow: hidden;\r\n  z-index: 9980;\r\n}\r\n\r\n.pcp-legacy-head {\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: space-between;\r\n  height: 34px;\r\n  padding: 0 10px;\r\n  background: #1c2333;\r\n  border-bottom: 1px solid var(--pcp-line-hair);\r\n  font: 700 12px/1 var(--pcp-font-sans);\r\n  color: var(--pcp-text-primary);\r\n}\r\n\r\n.pcp-legacy-modal iframe {\r\n  flex: 1 1 auto;\r\n  width: 100%;\r\n  border: 0;\r\n  background: #151a24;\r\n}\r\n\r\n@media (max-width: 640px) {\r\n  .pcp-hud-root {\r\n    bottom: calc(84px + env(safe-area-inset-bottom, 0px)); /* Above mobile bottom nav + 8px gap */\r\n    max-width: 94vw;\r\n    padding: 0 7px;\r\n    gap: 4px;\r\n  }\r\n  .pcp-hud-btn.hide-xs {\r\n    display: none;\r\n  }\r\n  .pcp-team-green-grid {\r\n    grid-template-columns: repeat(2, minmax(0, 1fr));\r\n  }\r\n}\r\n\r\n@media (max-width: 768px) {\r\n  .pcp-hud-root {\r\n    bottom: calc(84px + env(safe-area-inset-bottom, 0px));\r\n  }\r\n}\r\n\n/* Poke'Catch Planner v4.0.0 — Native-Grade Dark Hi-Tech Dashboard & Panel Styles */\r\nbody.pcp-panel-body,\r\n#screen-hitech {\r\n  margin: 0;\r\n  background: var(--pcp-bg-base, #151a24);\r\n  color: var(--pcp-text-primary, #eef2f9);\r\n  font-family: var(--pcp-font-sans);\r\n  font-size: 12.5px;\r\n  line-height: 1.4;\r\n  font-variant-numeric: tabular-nums;\r\n  box-sizing: border-box;\r\n}\r\n\r\n.pcp-app-shell {\r\n  max-width: 1180px;\r\n  margin: 0 auto;\r\n  padding: 10px 12px 48px;\r\n  box-sizing: border-box;\r\n}\r\n\r\n/* Single Segmented Top Bar (ZERO nested double sub-tabs!) */\r\n.pcp-topbar {\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: space-between;\r\n  gap: 8px;\r\n  margin-bottom: 10px;\r\n  flex-wrap: wrap;\r\n}\r\n\r\n.pcp-seg-bar {\r\n  display: inline-flex;\r\n  align-items: center;\r\n  gap: 3px;\r\n  padding: 3px;\r\n  background: #10141d;\r\n  border: 1px solid var(--pcp-line-hair, rgba(255, 255, 255, 0.08));\r\n  border-radius: 10px;\r\n  overflow-x: auto;\r\n  max-width: 100%;\r\n}\r\n\r\n.pcp-seg-btn {\r\n  appearance: none;\r\n  border: 0;\r\n  background: transparent;\r\n  color: var(--pcp-text-secondary, #a9b4cc);\r\n  font: 600 12px/1 var(--pcp-font-sans);\r\n  padding: 6px 11px;\r\n  border-radius: 7px;\r\n  cursor: pointer;\r\n  white-space: nowrap;\r\n  transition: background 0.14s ease, color 0.14s ease;\r\n}\r\n\r\n.pcp-seg-btn:hover {\r\n  color: #fff;\r\n  background: rgba(255, 255, 255, 0.05);\r\n}\r\n\r\n.pcp-seg-btn.active {\r\n  background: var(--pcp-bg-elev, #232c40);\r\n  color: #fff;\r\n  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);\r\n}\r\n\r\n/* Responsive Dashboard Grid: 2-column on Desktop 1280x800, 1-column on Tablet 820x1180 & Phone 390x844 */\r\n.pcp-grid-2 {\r\n  display: grid;\r\n  grid-template-columns: repeat(2, minmax(0, 1fr));\r\n  gap: 10px;\r\n}\r\n\r\n.pcp-stack {\r\n  display: flex;\r\n  flex-direction: column;\r\n  gap: 9px;\r\n}\r\n\r\n.pcp-card {\r\n  background: var(--pcp-bg-card, #1c2333);\r\n  border: 1px solid var(--pcp-line-hair, rgba(255, 255, 255, 0.08));\r\n  border-radius: var(--pcp-radius-card, 11px);\r\n  padding: 10px 12px;\r\n  box-shadow: var(--pcp-shadow-card);\r\n  box-sizing: border-box;\r\n  min-width: 0;\r\n}\r\n\r\n.pcp-card.is-hero {\r\n  background: linear-gradient(135deg, #1d2639 0%, #171e2d 100%);\r\n  border-color: rgba(91, 124, 250, 0.32);\r\n}\r\n\r\n.pcp-card-hd {\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: space-between;\r\n  gap: 8px;\r\n  margin-bottom: 7px;\r\n}\r\n\r\n.pcp-card-title {\r\n  font-size: 13px;\r\n  font-weight: 700;\r\n  color: var(--pcp-text-primary, #eef2f9);\r\n  display: inline-flex;\r\n  align-items: center;\r\n  gap: 6px;\r\n}\r\n\r\n.pcp-card-sub {\r\n  font-size: 11px;\r\n  color: var(--pcp-text-muted, #76829e);\r\n}\r\n\r\n/* Fixed-height skeleton preventing 0px -> content layout jump */\r\n.pcp-skeleton {\r\n  min-height: 84px;\r\n  border-radius: 9px;\r\n  background: linear-gradient(90deg, rgba(255,255,255,0.03) 25%, rgba(255,255,255,0.07) 50%, rgba(255,255,255,0.03) 75%);\r\n  background-size: 200% 100%;\r\n  display: flex;\r\n  align-items: center;\r\n  justify-content: center;\r\n  color: var(--pcp-text-muted);\r\n  font-size: 11.5px;\r\n}\r\n\r\n/* Single-Row Pillar Items (0.5-second scannability!) */\r\n.pcp-pillar-row {\r\n  display: grid;\r\n  grid-template-columns: auto minmax(110px, 1.1fr) minmax(150px, 2fr) auto;\r\n  align-items: center;\r\n  gap: 8px;\r\n  padding: 6px 8px;\r\n  border-radius: 8px;\r\n  background: var(--pcp-bg-base, #151a24);\r\n  border: 1px solid var(--pcp-line-hair, rgba(255, 255, 255, 0.06));\r\n}\r\n\r\n.pcp-pillar-row + .pcp-pillar-row {\r\n  margin-top: 5px;\r\n}\r\n\r\n.pcp-mon-title {\r\n  min-width: 0;\r\n}\r\n\r\n.pcp-mon-title .nm {\r\n  font-weight: 700;\r\n  font-size: 12px;\r\n  color: var(--pcp-text-primary);\r\n  display: flex;\r\n  align-items: center;\r\n  gap: 4px;\r\n  flex-wrap: wrap;\r\n}\r\n\r\n.pcp-mon-title .lv {\r\n  font-size: 11px;\r\n  color: var(--pcp-text-secondary);\r\n}\r\n\r\n.pcp-gain-text {\r\n  font-weight: 700;\r\n  font-size: 12px;\r\n  color: var(--pcp-accent-emerald, #34d399);\r\n  min-width: 0;\r\n}\r\n\r\n.pcp-cost-pill {\r\n  font-size: 11px;\r\n  font-weight: 600;\r\n  color: var(--pcp-accent-amber, #fbbf24);\r\n  background: rgba(251, 191, 36, 0.11);\r\n  border: 1px solid rgba(251, 191, 36, 0.28);\r\n  padding: 2px 7px;\r\n  border-radius: 999px;\r\n  white-space: nowrap;\r\n}\r\n\r\n.pcp-tag-multi {\r\n  display: inline-flex;\r\n  align-items: center;\r\n  padding: 1px 6px;\r\n  border-radius: 5px;\r\n  font-size: 10px;\r\n  font-weight: 700;\r\n  background: rgba(192, 132, 252, 0.16);\r\n  color: #e9d5ff;\r\n  border: 1px solid rgba(192, 132, 252, 0.35);\r\n}\r\n\r\n.pcp-tag-bottle {\r\n  display: inline-flex;\r\n  align-items: center;\r\n  padding: 1px 5px;\r\n  border-radius: 5px;\r\n  font-size: 10px;\r\n  font-weight: 600;\r\n  background: rgba(56, 189, 248, 0.12);\r\n  color: var(--pcp-accent-blue, #38bdf8);\r\n}\r\n\r\n.pcp-tag-bottle.is-rank {\r\n  background: rgba(248, 113, 113, 0.14);\r\n  color: #fca5a5;\r\n}\r\n\r\n/* Team lineup strip */\r\n.pcp-lineup-wrap {\r\n  display: flex;\r\n  flex-wrap: wrap;\r\n  gap: 5px;\r\n  margin-top: 5px;\r\n}\r\n\r\n/* Compact Tables (Weather Now/+1h/+2h, 4-Week Tower, 16-Boss Pokéblock) */\r\n.pcp-table {\r\n  width: 100%;\r\n  border-collapse: collapse;\r\n  font-size: 11.5px;\r\n}\r\n\r\n.pcp-table th,\r\n.pcp-table td {\r\n  text-align: left;\r\n  padding: 5px 7px;\r\n  border-bottom: 1px solid var(--pcp-line-hair);\r\n  vertical-align: middle;\r\n}\r\n\r\n.pcp-table th {\r\n  color: var(--pcp-text-muted);\r\n  font-weight: 600;\r\n  font-size: 11px;\r\n}\r\n\r\n.pcp-kv-strip {\r\n  display: flex;\r\n  flex-wrap: wrap;\r\n  gap: 6px;\r\n}\r\n\r\n.pcp-kv-box {\r\n  flex: 1 1 140px;\r\n  background: var(--pcp-bg-base, #151a24);\r\n  border: 1px solid var(--pcp-line-hair);\r\n  border-radius: 8px;\r\n  padding: 6px 9px;\r\n}\r\n\r\n.pcp-kv-box .k {\r\n  font-size: 10.5px;\r\n  color: var(--pcp-text-muted);\r\n}\r\n\r\n.pcp-kv-box .v {\r\n  font-size: 12.5px;\r\n  font-weight: 700;\r\n  color: var(--pcp-text-primary);\r\n  margin-top: 2px;\r\n}\r\n\r\n@media (max-width: 960px) {\r\n  .pcp-grid-2 {\r\n    grid-template-columns: minmax(0, 1fr);\r\n  }\r\n}\r\n\r\n@media (max-width: 640px) {\r\n  .pcp-app-shell {\r\n    padding: 7px 8px 72px;\r\n  }\r\n  .pcp-card {\r\n    padding: 8px 9px;\r\n  }\r\n  .pcp-pillar-row {\r\n    grid-template-columns: auto minmax(0, 1fr) auto;\r\n    gap: 6px;\r\n  }\r\n  .pcp-pillar-row .pcp-gain-text {\r\n    grid-column: 1 / -1;\r\n    font-size: 11.5px;\r\n    padding-left: 2px;\r\n  }\r\n}\r\n\r\n.pcp-seg-bar {\r\n  scrollbar-width: none;\r\n  -ms-overflow-style: none;\r\n}\r\n.pcp-seg-bar::-webkit-scrollbar {\r\n  display: none;\r\n  width: 0;\r\n  height: 0;\r\n}\r\n@media (max-width: 520px) {\r\n  .pcp-seg-bar {\r\n    gap: 2px;\r\n    padding: 2px;\r\n  }\r\n  .pcp-seg-btn {\r\n    font-size: 11.5px;\r\n    padding: 6px 8px;\r\n  }\r\n}\r\n";
  (document.head || document.documentElement).appendChild(st);
})();
/* --- MODULE: bridge/actions.js --- */
/**
 * Poke'Catch Planner v4.0.0 — Strong-Typed Message Protocol & Action Registry
 * Eliminates legacy untyped string mismatches (e.g. dead `deepVerify313`).
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_ACTIONS = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const PROTOCOL = 'pcp:v4';
  const VERSION = '4.0.0';

  const ACTIONS = Object.freeze({
    // Save bridge & off-main-thread parser
    SAVE_PARSE: 'save:parse',
    SAVE_TIME_TICK: 'save:timeTick',

    // Unified Compute Broker & Sim Worker actions
    COMPUTE_UG_SOLVE: 'compute:underground:solve',
    COMPUTE_RAID_DAILY: 'compute:raid:dailyShiny',
    COMPUTE_BOSS_SOLVE: 'compute:boss:solve',
    COMPUTE_BLOC_GRAD: 'compute:pokeblock:graduation',
    COMPUTE_BLOC_TODAY: 'compute:pokeblock:today',
    COMPUTE_CANDY_AVG: 'compute:candy:averageBest',
    COMPUTE_CANDY_LIGHT: 'compute:candy:todayLight',
    COMPUTE_CANDY_DEEP: 'compute:candy:deepVerify',
    COMPUTE_TOWER_SIM: 'compute:tower:simulate',
    COMPUTE_TOWER_CANDY: 'compute:tower:lowestCandy',
    COMPUTE_CULTIVATION: 'compute:cultivation:rankings',
    COMPUTE_CULTIVATION_GUIDE: 'compute:cultivation:guide',
    COMPUTE_BOSS_ROI: 'compute:boss:marginalRoi',
    COMPUTE_TASTE_SNIPE: 'compute:pokeblock:tasteSnipe',
    COMPUTE_FORECAST: 'compute:forecast:overview',
    COMPUTE_NPC_TRADES: 'compute:trade:npcForecast',
    COMPUTE_SLOT_LOOKAHEAD: 'compute:casino:slotLookahead',
    COMPUTE_FIXED_ROLL_BADGES: 'compute:rng:fixedRollBadges',
    COMPUTE_SNIPE_PLAN: 'compute:snipe:plan',
    COMPUTE_SMART_CANDY: 'compute:candyLine:floating',
    COMPUTE_GIANT_CARRY: 'compute:giant:carry',
    SELF_DIAGNOSTIC: 'compute:system:selfDiagnostic',

    // Cache & Worker lifecycle
    CACHE_GET: 'cache:get',
    CACHE_INVALIDATE: 'cache:invalidate',
    WORKER_PING: 'worker:ping',
    WORKER_STATUS: 'worker:status',
    WORKER_CANCEL: 'worker:cancel',
    OFFSCREEN_FORWARD: 'offscreen:forward',

    // UI Shell & Single-Owner Panel Routing
    UI_OPEN_PANEL: 'ui:panel:open',
    UI_CLOSE_PANEL: 'ui:panel:close',
    UI_OPEN_LEGACY: 'ui:legacy:open',
    UI_CLOSE_LEGACY: 'ui:legacy:close',
    UI_HUD_TOGGLE: 'ui:hud:toggle'
  });

  const ACTION_VALUES = new Set(Object.values(ACTIONS));

  const SNIPE_MODES = Object.freeze({
    FULL_AUTO: 'auto',     // 全自动模式：窗口到达后优先级高于手动预约
    DEFAULT: 'default'     // 默认模式：严格遵循用户手动预约
  });

  const GRADUATION_TABS = Object.freeze(['underground', 'pokeblock', 'candy']);
  const CULTIVATION_TABS = Object.freeze(['underground', 'pokeblock', 'candy', 'tower']);

  let seq = 0;

  function nextRequestId(prefix = 'req') {
    seq = (seq + 1) >>> 0;
    return `${prefix}_${Date.now().toString(36)}_${seq.toString(36)}`;
  }

  function isKnownAction(action) {
    return typeof action === 'string' && ACTION_VALUES.has(action);
  }

  function createRequest(action, payload = {}, meta = {}) {
    if (!isKnownAction(action)) {
      throw new TypeError(`[PCP_ACTIONS] Unknown action: ${String(action)}`);
    }
    return {
      protocol: PROTOCOL,
      version: VERSION,
      kind: 'request',
      id: meta.id || nextRequestId(),
      action,
      payload: payload && typeof payload === 'object' ? payload : {},
      sentAt: meta.sentAt || Date.now()
    };
  }

  function createResponse(requestOrId, result, meta = {}) {
    const id = typeof requestOrId === 'object' && requestOrId ? requestOrId.id : String(requestOrId || '');
    const action = typeof requestOrId === 'object' && requestOrId ? requestOrId.action : (meta.action || null);
    return {
      protocol: PROTOCOL,
      version: VERSION,
      kind: 'response',
      ok: true,
      id,
      action,
      cached: !!meta.cached,
      cacheKey: meta.cacheKey || null,
      elapsedMs: Number.isFinite(meta.elapsedMs) ? meta.elapsedMs : null,
      result
    };
  }

  function createErrorResponse(requestOrId, error, meta = {}) {
    const id = typeof requestOrId === 'object' && requestOrId ? requestOrId.id : String(requestOrId || '');
    const action = typeof requestOrId === 'object' && requestOrId ? requestOrId.action : (meta.action || null);
    const message = error instanceof Error ? error.message : String(error || 'Unknown error');
    return {
      protocol: PROTOCOL,
      version: VERSION,
      kind: 'response',
      ok: false,
      id,
      action,
      error: {
        code: (error && error.code) || meta.code || 'ERR_EXECUTION',
        message
      }
    };
  }

  function createProgressEvent(requestOrId, progress = {}) {
    const id = typeof requestOrId === 'object' && requestOrId ? requestOrId.id : String(requestOrId || '');
    const action = typeof requestOrId === 'object' && requestOrId ? requestOrId.action : (progress.action || null);
    return {
      protocol: PROTOCOL,
      version: VERSION,
      kind: 'progress',
      id,
      action,
      completed: Number.isFinite(progress.completed) ? progress.completed : 0,
      total: Number.isFinite(progress.total) ? progress.total : 0,
      label: progress.label || '',
      partial: progress.partial || null
    };
  }

  function validateRequest(msg) {
    if (!msg || typeof msg !== 'object') {
      return { valid: false, reason: 'Message must be an object' };
    }
    if (msg.protocol !== PROTOCOL) {
      return { valid: false, reason: `Invalid protocol: ${String(msg.protocol)}` };
    }
    if (msg.kind !== 'request') {
      return { valid: false, reason: `Expected kind="request", got ${String(msg.kind)}` };
    }
    if (!msg.id || typeof msg.id !== 'string') {
      return { valid: false, reason: 'Missing string request id' };
    }
    if (!isKnownAction(msg.action)) {
      return { valid: false, reason: `Unknown action: ${String(msg.action)}` };
    }
    if (msg.payload !== undefined && (msg.payload === null || typeof msg.payload !== 'object')) {
      return { valid: false, reason: 'Payload must be an object' };
    }
    return { valid: true, reason: '' };
  }

  return Object.freeze({
    PROTOCOL,
    VERSION,
    ACTIONS,
    SNIPE_MODES,
    GRADUATION_TABS,
    CULTIVATION_TABS,
    nextRequestId,
    isKnownAction,
    createRequest,
    createResponse,
    createErrorResponse,
    createProgressEvent,
    validateRequest
  });
});

;
/* --- MODULE: core/rng.js --- */
/**
 * Poke'Catch Planner v4.0.0 — Deterministic PRNG, Hashing, Timezone & Compact Number Utilities
 * Pure zero-DOM module usable in Node.js, Web Workers, Service Workers, and Content Scripts.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_RNG = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const CS_HASH_KEY = Object.freeze([24348, 41597, 15337, 49222]);

  function fnv1a(str) {
    const s = String(str ?? '');
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    }
    return h >>> 0;
  }

  function hash64(str) {
    const s = String(str ?? '');
    let a = 0x811c9dc5;
    let b = 0x9e3779b1;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      a = Math.imul(a ^ c, 16777619);
      b = Math.imul(b ^ c, 2246822519);
    }
    b ^= a >>> 13;
    return (a >>> 0).toString(36) + '.' + (b >>> 0).toString(36);
  }

  function lcg16807(seed) {
    let r = (seed >>> 0) % 2147483647 || 1;
    return function () {
      r = (r * 16807) % 2147483647;
      return r / 2147483647;
    };
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Official Poke'Catch fixedRoll exact deterministic hash PRNG
  function mkRoll(K, since, id) {
    if (!Array.isArray(K) || K.length < 4) return null;
    const seed = `${since ?? ''}:${id ?? ''}`;
    const prefixes = new Map();
    const imul = Math.imul;

    const fn = (f, n, i = 0) => {
      let p = prefixes.get(f);
      if (!p) {
        let y = 1779033703 ^ ((K[0] << 16) | K[1]);
        let l = 3144134277 ^ ((K[2] << 16) | K[3]);
        const prefix = `${seed}|${f}|`;
        for (let j = 0; j < prefix.length; j++) {
          const c = prefix.charCodeAt(j);
          y = imul(y ^ c, 2654435761);
          l = imul(l ^ c, 1597334677);
        }
        p = [y, l];
        prefixes.set(f, p);
      }
      let ye = p[0];
      let la = p[1];
      const suffix = `${n}|${i}`;
      for (let j = 0; j < suffix.length; j++) {
        const c = suffix.charCodeAt(j);
        ye = imul(ye ^ c, 2654435761);
        la = imul(la ^ c, 1597334677);
      }
      ye = imul(ye ^ (ye >>> 16), 2246822507) ^ imul(la ^ (la >>> 13), 3266489909);
      la = imul(la ^ (la >>> 16), 2246822507) ^ imul(ye ^ (ye >>> 13), 3266489909);
      return (4294967296 * (2097151 & la) + (ye >>> 0)) / 9007199254740992;
    };
    fn._seedTag = K.join(',') + '|' + seed;
    return fn;
  }

  function ugDice252(seed, seq, kind) {
    if (!seed || seed.id == null || seed.since == null || !Number.isSafeInteger(seq) || seq < 0 || !['plan', 'fight'].includes(kind)) {
      return null;
    }
    const r = mkRoll(CS_HASH_KEY, seed.since, seed.id);
    let [a, b, c, d] = [0, 1, 2, 3].map(j => Math.floor(r('away', 'under|' + seq + '|' + kind, j) * 4294967296) | 0);
    return function () {
      const n = (((a + b) | 0) + d) | 0;
      d = (d + 1) | 0;
      a = b ^ (b >>> 9);
      b = (c + (c << 3)) | 0;
      c = (((c << 21) | (c >>> 11)) + n) | 0;
      return (n >>> 0) / 4294967296;
    };
  }

  let parisFormatter = null;
  function parisDate(time = Date.now()) {
    parisFormatter ||= new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Paris',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    const parts = Object.fromEntries(parisFormatter.formatToParts(time).map(p => [p.type, p.value]));
    return `${parts.year}-${parts.month}-${parts.day}`;
  }

  function towerWeekKey(time = Date.now()) {
    const d = new Date(time);
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    return d.toISOString().slice(0, 10);
  }

  /**
   * Safely parses v0.6.31 compact display numbers ("16.3M", "250K", "1,25 B", "1 234 567").
   */
  function parseCompactNumber(input) {
    if (typeof input === 'number') return Number.isFinite(input) ? input : null;
    if (typeof input !== 'string') return null;
    const cleaned = input.trim().replace(/[\u00A0\u202F\s]/g, '');
    if (!cleaned) return null;
    const m = /^([+-]?\d+(?:[.,]\d+)?)\s*([kKmMbBtT]|万|亿)?$/.exec(cleaned);
    if (m) {
      let numStr = m[1];
      const suffix = (m[2] || '').toUpperCase();
      if (suffix) {
        numStr = numStr.replace(',', '.');
      } else if (/^\d{1,3}(,\d{3})+$/.test(numStr)) {
        numStr = numStr.replace(/,/g, '');
      } else {
        numStr = numStr.replace(',', '.');
      }
      const val = Number(numStr);
      if (!Number.isFinite(val)) return null;
      const mult = suffix === 'K' ? 1e3
        : suffix === 'M' ? 1e6
        : suffix === 'B' ? 1e9
        : suffix === 'T' ? 1e12
        : suffix === '万' ? 1e4
        : suffix === '亿' ? 1e8
        : 1;
      return val * mult;
    }
    const digitsOnly = cleaned.replace(/,/g, '');
    if (/^[+-]?\d+(\.\d+)?$/.test(digitsOnly)) {
      const val = Number(digitsOnly);
      return Number.isFinite(val) ? val : null;
    }
    return null;
  }

  return Object.freeze({
    CS_HASH_KEY,
    fnv1a,
    hash64,
    lcg16807,
    mulberry32,
    mkRoll,
    ugDice252,
    parisDate,
    towerWeekKey,
    parseCompactNumber
  });
});

;
/* --- MODULE: core/save-slim.js --- */
/**
 * Poke'Catch Planner v4.0.0 — Read-Only Save Unpacker, Slimmer & v0.6.31 FriendLend Extractor
 * Single Source of Truth for save normalization across main thread, save-worker, and sim-worker.
 * Strictly read-only: NEVER mutates input objects or writes to game localStorage.
 */
(function (root, factory) {
  const rng = (typeof module === 'object' && module.exports)
    ? require('./rng.js')
    : root.PCP_RNG;
  const api = factory(rng);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_SAVE_SLIM = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (RNG) {
  'use strict';

  const FRIENDS_CONFIG = Object.freeze({
    LEVELS: Object.freeze([1, 15, 40, 80]),
    BONUS: Object.freeze([1.03, 1.06, 1.10, 1.15]),
    LOOT: Object.freeze([0.03, 0.06, 0.10, 0.15]),
    SHINY_EGG: 0.01,
    MAX_LEND: 3,
    GIFT_WEIGHTS: Object.freeze([
      { id: 'exp-candy-s', count: 3, weights: [45, 40, 30, 15, 5] },
      { id: 'exp-candy-m', count: 1, weights: [25, 27, 30, 30, 25] },
      { id: 'razz-or-pinap', count: [1, 2], weights: [25, 23, 20, 18, 15] },
      { id: 'nanab-or-golden-razz', count: 1, weights: [0, 2, 5, 10, 12] },
      { id: 'exp-candy-xl', count: 1, weights: [4, 6, 10, 17, 25] },
      { id: 'rare-candy', count: 1, weights: [1, 2, 5, 10, 18] }
    ])
  });

  const RAID_CONFIG = Object.freeze({
    LEVEL: 100,
    MINE: 2,
    ALLIES: 2,
    LENT: 4,
    LEGENDS: 1,
    MAX_MEGA: 1,
    BOTS: 6,
    BOT_LEVEL: Object.freeze([97, 100]),
    BOT_STATS: 1,
    BOT_RANK: Object.freeze([1, 3]),
    BOT_FIT: 4,
    CATCH: 0.01,
    PITY: 150,
    CATCH_LEVEL: 5
  });

  const REGION_RANGES = Object.freeze([
    { key: 'kanto', lo: 1, hi: 151, badge: 'Maître', chapter: 13 },
    { key: 'johto', lo: 152, hi: 251, badge: 'Maître Johto', chapter: 29 },
    { key: 'hoenn', lo: 252, hi: 386, badge: 'Maître Hoenn', chapter: 47 },
    { key: 'sinnoh', lo: 387, hi: 493, badge: 'Maître Sinnoh', chapter: 64 },
    { key: 'unova', lo: 494, hi: 649, badge: 'Maître Unys', chapter: 82 },
    { key: 'kalos', lo: 650, hi: 721, badge: 'Maître Kalos', chapter: 100 }
  ]);

  const LEGEND_BASES = new Set([
    144, 145, 146, 150, 151,
    243, 244, 245, 249, 250, 251,
    377, 378, 379, 380, 381, 382, 383, 384, 385, 386,
    480, 481, 482, 483, 484, 485, 486, 487, 488, 489, 490, 491, 492, 493, 494,
    638, 639, 640, 641, 642, 643, 644, 645, 646, 647, 648, 649,
    716, 717, 718, 719, 720, 721
  ]);

  const MEGA_IDS = new Set([
    70031, 70061, 70062, 70091, 70151, 70181, 70651, 70801, 70941, 71151,
    71271, 71301, 71421, 71501, 71502, 71811, 72081, 72121, 72141, 72291,
    72481, 72541, 72571, 72601, 72821, 73021, 73031, 73061, 73081, 73101,
    73191, 73231, 73341, 73541, 73591, 73621, 73731, 73761, 73801, 73811,
    73821, 73831, 73841, 74281, 74451, 74481, 74601, 74751, 75311, 77191
  ]);

  function baseOfId(id) {
    const n = +id || 0;
    if (MEGA_IDS.has(n)) return Math.floor((n - 70000) / 10);
    if (n >= 90000) return 25;
    if (n >= 10000) return Math.floor(n / 100);
    return n;
  }

  function isLegendId(id) {
    return LEGEND_BASES.has(baseOfId(id));
  }

  function isMegaId(id) {
    return MEGA_IDS.has(+id || 0);
  }

  function regionOfDexId(id) {
    const b = baseOfId(id);
    for (const r of REGION_RANGES) {
      if (b >= r.lo && b <= r.hi) return r.key;
    }
    return 'kanto';
  }

  function isCopyUid(uid) {
    return typeof uid === 'string' && uid.startsWith('f:');
  }

  function parseCopyUid(uid) {
    if (!isCopyUid(uid)) return null;
    const parts = uid.split(':');
    if (parts.length < 3) return null;
    return {
      friendUid: parts[1],
      origUid: parts.slice(2).join(':')
    };
  }

  function friendshipLevelOfPoints(points) {
    const pts = Math.max(0, +points || 0);
    let lv = 0;
    for (const t of FRIENDS_CONFIG.LEVELS) {
      if (pts >= t) lv++;
    }
    return lv; // 0..4
  }

  function raidStatMultOfLevel(level) {
    const lv = Math.max(0, Math.min(4, Math.floor(+level || 0)));
    return lv >= 1 ? FRIENDS_CONFIG.BONUS[lv - 1] : 1;
  }

  function ugLootBonusOfLevel(level) {
    const lv = Math.max(0, Math.min(4, Math.floor(+level || 0)));
    return lv >= 1 ? FRIENDS_CONFIG.LOOT[lv - 1] : 0;
  }

  function computeFriendshipPoints(friendObj, fl) {
    const fuid = String(friendObj?.uid ?? friendObj?.from ?? '');
    const serverPts = Math.max(0, +(friendObj?.pts ?? 0) || 0);
    const since = friendObj?.since;
    let localOut = 0;
    const fpEntry = fl?.fp?.[fuid];
    if (Array.isArray(fpEntry)) {
      if (since == null || fpEntry[1] == null || fpEntry[1] === since) {
        localOut = Math.max(0, +fpEntry[0] || 0);
      }
    } else if (Number.isFinite(+fpEntry)) {
      localOut = Math.max(0, +fpEntry);
    }
    let fpIn = 0;
    if (Array.isArray(friendObj?.fpIn)) {
      if (since == null || friendObj.fpIn[1] == null || friendObj.fpIn[1] === since) {
        fpIn = Math.max(0, +friendObj.fpIn[0] || 0);
      }
    } else if (Number.isFinite(+friendObj?.fpIn)) {
      fpIn = Math.max(0, +friendObj.fpIn);
    }
    return serverPts + localOut + fpIn;
  }

  function completedRegionsOfSave(S) {
    const badgesList = Array.isArray(S?.adv?.badges)
      ? S.adv.badges
      : Object.keys(S?.adv?.badges || {}).filter(k => S.adv.badges[k]);
    const badgeSet = new Set(badgesList);
    const unlocked = Math.max(0, +(S?.adv?.unlocked ?? S?.story?.unlocked ?? 0) || 0);
    const done = new Set();
    for (const r of REGION_RANGES) {
      if (badgeSet.has(r.badge) || unlocked > r.chapter) {
        done.add(r.key);
      }
    }
    return done;
  }

  // Exact SaveWire fmt:2 unpacker
  function unpackSave(y) {
    if (!y || typeof y !== 'object' || y.fmt !== 2 || !y.mz) return y;
    const k = y.mz;
    const r = Array.isArray(k.r) ? k.r : [];
    const w = Array.isArray(k.w) ? k.w : [];
    const o = { ...y };
    delete o.mz;
    delete o.fmt;
    const b36 = s => (typeof s === 'string' && /^[0-9a-z]{8}/.test(s) ? parseInt(s.slice(0, 8), 36) : NaN);
    o.mons = (k.m || []).map((a) => {
      if (!Array.isArray(a)) return a;
      const p = { shiny: false };
      if (a[0] != null) p.uid = a[0];
      if (a[1] != null) p.id = a[1];
      if (a[2] != null) p.level = a[2];
      if (a[3] != null) p.xp = a[3];
      if (a[4] != null) p.reg = r[a[4]];
      if (a[5] != null) p.where = w[a[5]];
      if (Number.isSafeInteger(a[6]) && Number.isSafeInteger(b36(a[0]))) p.caughtAt = b36(a[0]) + a[6];
      if (a[7] && typeof a[7] === 'object' && !Array.isArray(a[7])) Object.assign(p, a[7]);
      return p;
    });
    if (k.dx === 1 && y.dex && typeof y.dex === 'object') {
      o.dex = {};
      for (const id of Object.keys(y.dex)) {
        const a = y.dex[id];
        if (!Array.isArray(a)) {
          o.dex[id] = a;
          continue;
        }
        const d = {};
        if (Number.isSafeInteger(a[2]) && a[2] >= 0) {
          d.regs = {};
          for (let p = 0; p < r.length; p++) if (a[2] & (1 << p)) d.regs[r[p]] = 1;
        }
        if (a[0] != null) d.caught = a[0];
        if (a[1] != null) d.firstAt = a[1];
        if (a.length > 3 && a[3] !== null) d.shiny = a[3];
        if (a.length > 4 && a[4] !== null) d.n = a[4];
        o.dex[id] = d;
      }
    }
    return o;
  }

  function normalizeFriendLend(S, meta = {}) {
    const today = meta.todayParis || RNG.parisDate(meta.now || Date.now());
    const rawFl = S?.fl && typeof S.fl === 'object' ? S.fl : null;
    const sameDay = rawFl?.day === today;
    const fp = rawFl?.fp && typeof rawFl.fp === 'object' ? { ...rawFl.fp } : {};
    const steps = rawFl?.steps && typeof rawFl.steps === 'object' ? { ...rawFl.steps } : {};
    const rawCopies = rawFl?.copies && typeof rawFl.copies === 'object' ? rawFl.copies : {};
    const used = sameDay && rawFl?.used && typeof rawFl.used === 'object' ? { ...rawFl.used } : {};
    const under = sameDay && rawFl?.under && typeof rawFl.under === 'object' ? { ...rawFl.under } : {};
    const raid = sameDay ? (+rawFl?.raid ? 1 : 0) : 0;

    // Collect friend metadata from save S.friends / meta.friendsList / copies[].lent
    const rawFriendsList = Array.isArray(meta.friendsList)
      ? meta.friendsList
      : Array.isArray(S?.friends?.list)
      ? S.friends.list
      : Array.isArray(S?.friends)
      ? S.friends
      : [];

    const friendsByUid = new Map();
    for (const f of rawFriendsList) {
      if (!f || !f.uid) continue;
      if (f.status && f.status !== 'accepted') continue;
      const fuid = String(f.uid);
      const pts = computeFriendshipPoints(f, { fp });
      const level = friendshipLevelOfPoints(pts);
      friendsByUid.set(fuid, {
        uid: fuid,
        name: f.name || `Friend ${fuid}`,
        pts,
        since: f.since ?? null,
        level,
        statMult: raidStatMultOfLevel(level),
        lootBonus: ugLootBonusOfLevel(level),
        sprite: f.sprite || 'red',
        frame: f.frame || null,
        lend: Array.isArray(f.lend) ? f.lend.slice(0, FRIENDS_CONFIG.MAX_LEND) : []
      });
    }

    // Track copies currently away in Underground expeditions
    const awayUnderUids = new Set();
    for (const sl of S?.under?.slots || []) {
      if (!sl || sl.recalled != null || sl.claimed) continue;
      for (const m of sl.mons || []) {
        const u = typeof m === 'object' ? m?.uid : m;
        if (u) awayUnderUids.add(String(u));
      }
    }

    const doneRegions = completedRegionsOfSave(S);
    const copiesMap = new Map();
    const perFriendCount = new Map();

    function registerCopy(copyUid, monObj) {
      if (!isCopyUid(copyUid) || !monObj || !monObj.id) return;
      const id = +monObj.id;
      if (!(id > 0) || isLegendId(id)) return; // Legends are never lent in v0.6.31
      const parsed = parseCopyUid(copyUid);
      const fuid = String(monObj.lent?.from ?? parsed?.friendUid ?? '');
      if (!fuid) return;
      const currentCount = perFriendCount.get(fuid) || 0;
      if (currentCount >= FRIENDS_CONFIG.MAX_LEND && !copiesMap.has(copyUid)) return;

      let fMeta = friendsByUid.get(fuid);
      if (!fMeta) {
        const pts = computeFriendshipPoints({ uid: fuid, pts: monObj.lent?.pts ?? 0, since: monObj.lent?.since }, { fp });
        const level = Number.isInteger(monObj.lent?.level) && monObj.lent.level >= 0 && monObj.lent.level <= 4
          ? monObj.lent.level
          : friendshipLevelOfPoints(pts);
        fMeta = {
          uid: fuid,
          name: monObj.lent?.name || `Friend ${fuid}`,
          pts,
          since: null,
          level,
          statMult: raidStatMultOfLevel(level),
          lootBonus: ugLootBonusOfLevel(level),
          sprite: 'red',
          frame: null,
          lend: []
        };
        friendsByUid.set(fuid, fMeta);
      }

      const nativeRegion = regionOfDexId(id);
      const usedToday = !!used[copyUid];
      const awayUnder = awayUnderUids.has(copyUid);
      // If save explicitly specifies badges/story progress, check region completion; if minimal test fixture has no story/adv object, default unlocked unless marked
      const hasStoryInfo = !!(S?.adv || S?.story);
      const ownRegionLocked = hasStoryInfo ? !doneRegions.has(nativeRegion) : false;
      const lv = Math.max(1, Math.min(100, Math.floor(+monObj.level || +monObj.l || 1)));
      const rk = Math.max(0, Math.min(5, Math.floor(+(monObj.rank ?? monObj.r) || 0)));

      if (!copiesMap.has(copyUid)) perFriendCount.set(fuid, currentCount + 1);
      copiesMap.set(copyUid, {
        u: copyUid,
        uid: copyUid,
        i: id,
        id,
        l: lv,
        level: lv,
        x: 0,
        r: rk,
        rank: rk,
        s: !!(monObj.shiny || monObj.s) ? 1 : 0,
        shiny: !!(monObj.shiny || monObj.s),
        taste: monObj.taste || null,
        b: Array.isArray(monObj.ban) ? monObj.ban.slice() : (Array.isArray(monObj.b) ? monObj.b.slice() : null),
        w: awayUnder ? 'under' : 'friend',
        borrowed: true,
        lent: {
          from: fuid,
          name: monObj.lent?.name || fMeta.name,
          u: monObj.lent?.u || parsed?.origUid || ''
        },
        friendUid: fuid,
        friendName: monObj.lent?.name || fMeta.name,
        friendshipPoints: fMeta.pts,
        friendshipLevel: fMeta.level,
        statMult: fMeta.statMult,
        lootBonus: fMeta.lootBonus,
        nativeRegion,
        usedToday,
        awayUnder,
        ownRegionLocked,
        lockReason: ownRegionLocked
          ? 'Région pas encore terminée'
          : usedToday
          ? "Déjà emprunté aujourd'hui"
          : awayUnder
          ? 'En expédition souterraine'
          : null,
        unlocked: !usedToday && !awayUnder && !ownRegionLocked
      });
    }

    for (const [uid, mon] of Object.entries(rawCopies)) {
      registerCopy(uid, mon);
    }
    for (const f of friendsByUid.values()) {
      for (const m of f.lend) {
        if (!m || !m.id) continue;
        const origU = m.uid ?? m.u ?? m.id;
        const copyUid = isCopyUid(String(origU)) ? String(origU) : `f:${f.uid}:${origU}`;
        if (!copiesMap.has(copyUid)) {
          registerCopy(copyUid, { ...m, lent: { from: f.uid, name: f.name, u: String(origU) } });
        }
      }
    }

    const borrowedMons = [...copiesMap.values()];
    const copiesRecord = Object.fromEntries(borrowedMons.map(m => [m.u, m]));

    return {
      today,
      fgDay: typeof S?.fgDay === 'string' ? S.fgDay : null,
      sentGiftToday: S?.fgDay === today,
      giftsGot: Array.isArray(S?.giftsGot) ? S.giftsGot.slice(-200) : [],
      fl: {
        day: today,
        rawDay: rawFl?.day || null,
        fp,
        steps,
        used,
        under,
        raid,
        copies: copiesRecord
      },
      friends: [...friendsByUid.values()],
      borrowedMons,
      doneRegions: [...doneRegions]
    };
  }

  function extractDexLists(S, mons) {
    const dex = Array.isArray(S?.dex) ? Object.fromEntries(S.dex.map((d, i) => [i, d])) : (S?.dex && typeof S.dex === 'object' ? S.dex : {});
    const shinySet = new Set();
    const caughtSet = new Set();
    const dexHere = {};

    for (const [k, d] of Object.entries(dex)) {
      const id = +k;
      if (!(id > 0) || !d) continue;
      if (d.caught || d === 1 || d === true || d.shiny) caughtSet.add(id);
      if (d.shiny) shinySet.add(id);
      if (d.regs && typeof d.regs === 'object') {
        for (const rg of Object.keys(d.regs)) {
          if (d.regs[rg]) (dexHere[rg] ||= []).push(id);
        }
      }
    }
    // Real saves store seen/seenShiny either as arrays OR as object maps ({ "25": true }).
    const idListOf = (v) => {
      if (!v) return [];
      if (Array.isArray(v)) return v;
      if (v instanceof Set || v instanceof Map) return [...v.keys()];
      if (typeof v === 'object') return Object.keys(v).filter(k => v[k]);
      return [];
    };
    for (const id of idListOf(S?.seenShiny)) if (+id > 0) shinySet.add(+id);
    for (const id of idListOf(S?.seen)) {
      if (+id > 0 && S?.dex && S.dex[id] && (S.dex[id].caught || S.dex[id] === 1)) caughtSet.add(+id);
    }
    for (const m of mons) {
      if (m.i > 0 && !m.borrowed) {
        caughtSet.add(m.i);
        if (m.s) shinySet.add(m.i);
      }
    }
    return {
      dexShiny: [...shinySet].sort((a, b) => a - b),
      dexCaught: [...caughtSet].sort((a, b) => a - b),
      dexHere
    };
  }

  function slimSave(rawOrObj, meta = {}) {
    const parsed = typeof rawOrObj === 'string' ? JSON.parse(rawOrObj) : rawOrObj;
    const S = unpackSave(parsed) || {};
    const now = meta.now || Date.now();
    const today = meta.todayParis || RNG.parisDate(now);

    const teamUids = Array.isArray(S.team) ? S.team.map(String) : [];
    const teamSet = new Set(teamUids);
    const candyAway = new Set(
      ((S.candy?.run?.mons) || [])
        .map(m => String(m?.src ?? ''))
        .filter(Boolean)
    );

    const mons = [];
    const seenOwn = new Set();
    function pushOwnMon(m, where) {
      if (!m || m.uid == null || !(m.id > 0)) return;
      const uid = String(m.uid);
      if (isCopyUid(uid) || seenOwn.has(uid)) return;
      seenOwn.add(uid);
      const regNorm = m.reg === 'kanto2' ? 'johto' : (m.reg || 'kanto');
      const link89 = S.link?.to ? regNorm === S.link.to : false;
      mons.push({
        u: m.uid,
        i: +m.id,
        l: Math.max(1, Math.floor(+m.level || 1)),
        x: Math.max(0, +m.xp || 0),
        s: m.shiny ? 1 : 0,
        r: Math.max(0, Math.min(5, Math.floor(+m.rank || 0))),
        c: +m.caughtAt || 0,
        w: where,
        inParty: teamSet.has(uid),
        td: Math.max(0, Math.floor(+m.td || 0)),
        taste: m.taste || null,
        fav: m.fav ? 1 : 0,
        ...(link89 ? { link89: true } : {}),
        ...(m.reg ? { towerRegion: m.reg } : {}),
        ...(m.ot ? { o: 1 } : {}),
        ...(m.shiny && Number.isInteger(+m.wk) ? { wk: +m.wk } : {}),
        ...(Array.isArray(m.ban) && m.ban.length ? { b: m.ban.filter(x => typeof x === 'string') } : {})
      });
    }

    for (const m of S.mons || []) {
      if (!m || m.uid == null) continue;
      const uid = String(m.uid);
      const where = candyAway.has(uid) ? 'candy' : (teamSet.has(uid) ? 'team' : 'box');
      pushOwnMon(m, where);
    }
    for (const x of S.pension?.mons || []) {
      const m = x?.mon || x;
      if (m) pushOwnMon(m, 'pension');
    }
    (S.under?.slots || []).forEach((sl, idx) => {
      for (const m of sl?.mons || []) {
        if (m && !isCopyUid(String(m.uid || ''))) pushOwnMon(m, 'under' + idx);
      }
    });

    const friendCtx = normalizeFriendLend(S, { ...meta, now, todayParis: today });
    const { dexShiny, dexCaught, dexHere } = Array.isArray(S.dexShiny)
      ? {
          dexShiny: [...new Set(S.dexShiny.map(Number))].sort((a, b) => a - b),
          dexCaught: Array.isArray(S.dexCaught) ? [...new Set(S.dexCaught.map(Number))].sort((a, b) => a - b) : [],
          dexHere: S.dexHere || {}
        }
      : extractDexLists(S, mons);

    const items = {};
    for (const [k, v] of Object.entries(S.items || {})) {
      if (Number.isFinite(+v) && +v > 0) items[k] = +v;
    }

    // Preserve all v0.6.31 eventTeams including 'lend' and 'raid:<reg>' (own + 'f:' copies)
    const eventTeams = {};
    if (S.eventTeams && typeof S.eventTeams === 'object') {
      for (const [k, v] of Object.entries(S.eventTeams)) {
        if (!Array.isArray(v)) continue;
        if (k === 'lend') {
          eventTeams[k] = v.filter(u => !isCopyUid(String(u))).slice(0, FRIENDS_CONFIG.MAX_LEND);
        } else if (k.startsWith('raid:')) {
          eventTeams[k] = v.slice(0, RAID_CONFIG.MINE + RAID_CONFIG.LENT);
        } else if (/^(league:[a-z]+|zone:\d+|under:\d+|wb|bloc|candy)$/.test(k)) {
          eventTeams[k] = v.slice(0, k.startsWith('under:') ? 3 : 10);
        }
      }
    }

    // Underground state including v0.6.31 slot.fb loot bonus
    const under = S.under ? {
      day: S.under.day || null,
      sent: +S.under.sent || 0,
      extra: Math.max(0, Math.min(3, +S.under.extra || 0)),
      seq: Number.isSafeInteger(S.under.n) && S.under.n >= 0 ? S.under.n : 0,
      used: S.under.used && typeof S.under.used === 'object' ? { ...S.under.used } : {},
      gems: S.under.gems && typeof S.under.gems === 'object' ? { ...S.under.gems } : {},
      geodes: Array.isArray(S.under.geodes) ? S.under.geodes.map(x => +x || 0) : null,
      opened: Array.isArray(S.under.opened) ? S.under.opened.map(x => +x || 0) : [0, 0, 0, 0, 0],
      stoneDry: Number.isFinite(+S.under.stoneDry) ? +S.under.stoneDry : 0,
      plates: S.under.plates && typeof S.under.plates === 'object'
        ? Object.keys(S.under.plates).filter(k => S.under.plates[k])
        : [],
      next: Array.isArray(S.under.next) ? S.under.next.slice() : null,
      shown: Array.isArray(S.under.shown) ? S.under.shown.slice() : null,
      slots: (S.under.slots || []).map((sl, i) => {
        const rawFb = +(sl?.fb || 0);
        const fb = rawFb > 0 && rawFb <= 0.5 ? rawFb : 0;
        const monUids = (sl?.mons || []).map(m => (typeof m === 'object' ? m?.uid : m)).filter(Boolean);
        return {
          bay: Number.isInteger(sl?.bay) ? sl.bay : i,
          theme: sl?.theme || sl?.key || null,
          mons: monUids,
          fb,
          from: +sl?.from || 1,
          floor: +(sl?.floor || sl?.best || sl?.res?.floors || 0),
          start: sl?.start || null,
          end: sl?.end || null,
          rc: sl?.recalled != null ? (+sl.recalled || 1) : null
        };
      })
    } : null;

    // Raids state including v0.6.31 allies & allyFrom ('f-<friendUid>')
    const raids = {
      day: today,
      allies: Array.isArray(S.raids?.allies) ? S.raids.allies.map(a => ({ ...a })) : [],
      allyFrom: Array.isArray(S.raids?.allyFrom) ? S.raids.allyFrom.map(f => ({ ...f })) : [],
      pity: S.raids?.pity && typeof S.raids.pity === 'object' ? { ...S.raids.pity } : {},
      done: S.raids?.done && typeof S.raids.done === 'object' ? { ...S.raids.done } : {},
      reroll: S.raids?.reroll || null,
      ignoreLock: !!S.raids?.ignoreLock
    };

    const badgesArr = Array.isArray(S.adv?.badges)
      ? S.adv.badges.slice()
      : Array.isArray(S.story?.badges)
      ? S.story.badges.slice()
      : Object.keys(S.adv?.badges || {}).filter(k => S.adv.badges[k]);

    const story = {
      unlocked: Math.max(0, +(S.adv?.unlocked ?? S.story?.unlocked ?? 0) || 0),
      chapter: Math.max(0, +(S.adv?.chapter ?? S.story?.chapter ?? 0) || 0),
      node: Math.max(0, +(S.adv?.node ?? S.story?.node ?? 0) || 0),
      badges: badgesArr,
      paid: Object.keys(S.adv?.paidLeaders || {}).filter(k => S.adv.paidLeaders[k])
    };

    const zone = S.adv?.zone;
    const cur = zone && typeof zone === 'object' ? {
      zone: String(zone.id ?? ''),
      foe: String(zone.foe ?? zone.id ?? ''),
      riddle: zone.riddle || S.adv?.pending?.riddle?.key || null,
      elite: Math.max(0, Math.min(5, Math.floor(+zone.elite || 0))),
      chroma: Math.max(0, Math.min(2, Math.floor(+zone.chroma || 0)))
    } : (S.cur || null);

    // Lightweight read-only extractions for Mega stones, Casino, Pension, Fossils, Puzzles & NPC Trades
    const mega = S.mega && typeof S.mega === 'object' ? {
      g: S.mega.g && typeof S.mega.g === 'object' ? { ...S.mega.g } : {},
      s: S.mega.s && typeof S.mega.s === 'object' ? { ...S.mega.s } : {},
      r: S.mega.r && typeof S.mega.r === 'object' ? { ...S.mega.r } : {},
      nd: S.mega.nd && typeof S.mega.nd === 'object' ? { ...S.mega.nd } : {},
      qd: S.mega.qd && typeof S.mega.qd === 'object' ? { ...S.mega.qd } : {},
      dry: S.mega.dry && typeof S.mega.dry === 'object'
        ? Object.fromEntries(Object.entries(S.mega.dry).map(([k, v]) => [k, { n: +v?.n || 0, s: +v?.s || 0 }]))
        : {},
      spot: S.mega.spot || null
    } : null;

    const sqKeys = ['1x1','5x1','10x1','50x1','100x1','250x1','1x3','5x3','10x3','50x3','100x3','250x3','1x5','5x5','10x5','50x5','100x5','250x5'];
    const rawSq = S.casino?.n?.sq && typeof S.casino.n.sq === 'object' ? S.casino.n.sq : (S.casino?.sq || {});
    const sq = {};
    for (const k of new Set([...sqKeys, ...Object.keys(rawSq || {})])) {
      const v = Math.max(0, Math.floor(+rawSq?.[k] || 0));
      if (v > 0 || k.endsWith('x3')) sq[k] = v;
    }
    const casino = S.casino || items.coin ? {
      coins: Math.max(0, Math.floor(+(items.coin ?? S.casino?.coins ?? 0))),
      sq,
      mys: Math.max(0, Math.floor(+(S.casino?.n?.mys ?? S.casino?.mys ?? 0))),
      paid: Math.max(0, Math.floor(+(S.casino?.n?.paid ?? S.casino?.paid ?? 0))),
      gauge: Math.max(0, Math.floor(+(S.casino?.gauge || 0))),
      stage: Math.max(0, Math.floor(+(S.casino?.stage || 0))),
      push: {
        k: Math.max(0, Math.floor(+(S.casino?.push?.k || 0))),
        mc: Math.max(0, Math.floor(+(S.casino?.push?.mc || 0))),
        gg: Math.max(0, Math.floor(+(S.casino?.push?.tb?.gg || 0)))
      }
    } : null;

    const pension = S.pension && typeof S.pension === 'object' ? {
      tick: +S.pension.tick || null,
      egg: Math.max(0, +S.pension.egg || 0),
      k: Math.max(0, Math.floor(+(S.pension.k ?? S.eggN ?? 0))),
      bx: Math.max(0, Math.floor(+S.pension.bx || 0)),
      mons: (S.pension.mons || []).map(x => {
        const pm = x?.mon || x;
        return pm ? { uid: pm.uid, id: +pm.id, level: +pm.level || 1, xp: +pm.xp || 0, rank: +pm.rank || 0, shiny: !!pm.shiny, candy: +x?.candy || 0 } : null;
      }).filter(Boolean),
      eggs: (S.pension.eggs || []).map(e => ({
        uid: e.uid,
        k: Number.isInteger(e.k) ? e.k : null,
        id: +e.id,
        reg: e.reg || 'kanto',
        sp: e.sp || 0,
        bx: e.bx || 0,
        paId: e.pa?.id || null,
        laidAt: +e.laidAt || 0,
        hatchAt: +e.hatchAt || 0
      }))
    } : null;

    const gifts = S.adv?.gifts && typeof S.adv.gifts === 'object'
      ? Object.keys(S.adv.gifts).filter(k => S.adv.gifts[k])
      : [];

    const dexNormal = [];
    for (const [idStr, d] of Object.entries(S.dex || {})) {
      if (d && (d.n === 1 || (d.caught > 0 && !d.shiny))) dexNormal.push(+idStr);
    }

    return {
      v: 4,
      readAt: now,
      today,
      trainer: S.trainer?.name || S.trainer || null,
      seed: S.seed || (S.trainer && (S.trainer.since != null || S.trainer.id != null)
        ? { since: S.trainer.since ?? '', id: S.trainer.id ?? '' }
        : { since: '', id: '' }),
      money: Number.isFinite(+S.money) ? +S.money : 0,
      battles: Math.max(0, Math.floor(+(S.stats?.battles ?? S.battles ?? 0))),
      wildN: Number.isFinite(+S.wildN) ? Math.max(0, Math.floor(+S.wildN)) : 0,
      fossilN: Number.isFinite(+S.fossilN) ? Math.max(0, Math.floor(+S.fossilN)) : 0,
      eggServer: !!(meta.eggServer ?? S.cloud?.eggServer),
      lastTick: S.lastTick || null,
      autoSwitch: S.autoSwitch !== false,
      linkSide: S.link?.side || S.linkSide || null,
      travelTo: Array.isArray(S.travel?.to) ? S.travel.to.slice() : (Array.isArray(S.travelTo) ? S.travelTo.slice() : ['kanto']),
      team: teamUids,
      buddy: S.buddy?.uid || S.buddy || null,
      mons,
      dexShiny,
      dexCaught,
      dexNormal,
      dexHere,
      items,
      buffs: S.buffs || {},
      story,
      gifts,
      cur,
      elite: S.elite || null,
      mega,
      casino,
      pension,
      under,
      bloc: S.bloc || null,
      candy: S.candy || null,
      tradeWish: Array.isArray(S.tradeWish) ? S.tradeWish.slice(0, 12) : [],
      worldOuts: Array.isArray(S.worldOuts) ? S.worldOuts.length : 0,
      hasDirectTradeOut: !!S.tradeOut,
      serverDaily: meta.serverDaily || S.serverDaily || null,
      tower: S.tower ? {
        paid: S.tower.paid || {},
        top: Math.max(0, Math.floor(+S.tower.top || 0)),
        bestFloor: Math.max(0, Math.floor(+(S.tower.best?.floor ?? S.tower.bestFloor ?? 0))),
        bestWeek: S.tower.best?.week ?? S.tower.bestWeek ?? null,
        runFloor: Math.max(0, Math.floor(+(S.tower.run?.floor ?? S.tower.runFloor ?? 0))),
        bp: Math.max(0, Math.floor(+S.tower.bp || 0))
      } : null,
      eventTeams,
      raids,
      fgDay: friendCtx.fgDay,
      sentGiftToday: friendCtx.sentGiftToday,
      giftsGot: friendCtx.giftsGot,
      fl: friendCtx.fl,
      friends: friendCtx.friends,
      borrowedMons: friendCtx.borrowedMons,
      doneRegions: friendCtx.doneRegions,
      ugGoal: S.ugGoal || 'legend'
    };
  }

  function slimFromRaw(rawJson, meta = {}) {
    return slimSave(JSON.parse(rawJson), meta);
  }

  /**
   * Computes Underground expedition `fb` loot bonus from a team (own + at most 1 borrowed mon).
   * Guard per v0.6.31: applied only when `0 < fb <= 0.5`.
   */
  function calcTeamUndergroundFb(teamMons) {
    let fb = 0;
    for (const m of teamMons || []) {
      if (!m) continue;
      const b = m.borrowed ? (+m.lootBonus || ugLootBonusOfLevel(m.friendshipLevel)) : 0;
      if (b > fb) fb = b;
    }
    return fb > 0 && fb <= 0.5 ? fb : 0;
  }

  /**
   * Applies v0.6.31 Underground stochastic rounding loot bonus `x * (1 + fb)` -> `floor(y) + (rand < frac(y) ? 1 : 0)`.
   */
  function applyUndergroundLootFb(amount, fb, randFn = Math.random) {
    const base = Math.max(0, +amount || 0);
    if (!(fb > 0 && fb <= 0.5) || base === 0) return base;
    const scaled = base * (1 + fb);
    const whole = Math.floor(scaled);
    const frac = scaled - whole;
    return whole + (frac > 0 && randFn() < frac ? 1 : 0);
  }

  return Object.freeze({
    FRIENDS_CONFIG,
    RAID_CONFIG,
    REGION_RANGES,
    baseOfId,
    isLegendId,
    isMegaId,
    regionOfDexId,
    isCopyUid,
    parseCopyUid,
    friendshipLevelOfPoints,
    raidStatMultOfLevel,
    ugLootBonusOfLevel,
    computeFriendshipPoints,
    completedRegionsOfSave,
    unpackSave,
    normalizeFriendLend,
    slimSave,
    slimFromRaw,
    calcTeamUndergroundFb,
    applyUndergroundLootFb
  });
});

;
/* --- MODULE: core/result-cache.js --- */
/**
 * Poke'Catch Planner v4.0.0 — Fine-Grained Domain Fingerprint & Two-Tier Result Cache
 * Guarantees ZERO redundant recomputations across volatile battle ticks
 * (`money`, `battles`, `wildN`, `lastTick`, `updatedAt`, `readAt`, intra-level `xp` / `x`).
 */
(function (root, factory) {
  const rng = (typeof module === 'object' && module.exports) ? require('./rng.js') : root.PCP_RNG;
  const actions = (typeof module === 'object' && module.exports) ? require('../bridge/actions.js') : root.PCP_ACTIONS;
  const api = factory(rng, actions, root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_RESULT_CACHE = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (RNG, ACTIONS, root) {
  'use strict';

  const CACHE_VERSION = 'v4.0.0';
  const IDB_NAME = 'pcp_result_cache_v4';
  const IDB_STORE = 'entries';

  function ownerToken(snap) {
    if (!snap) return 'anon';
    const s = snap.seed || {};
    return `${s.since ?? ''}:${s.id ?? snap.trainer ?? 'local'}`;
  }

  function tasteToken(taste) {
    if (!taste || typeof taste !== 'object') return '';
    const h = taste.h || '';
    const up = taste.up && typeof taste.up === 'object'
      ? Object.keys(taste.up).sort().filter(k => +taste.up[k] > 0).map(k => `${k}:${+taste.up[k]}`).join(',')
      : '';
    return `${h}|${up}`;
  }

  function banToken(b) {
    return Array.isArray(b) && b.length ? b.slice().sort().join(',') : '';
  }

  // Combat mon digest: deliberately EXCLUDES volatile `x` (intra-level XP), `c` (caughtAt), etc.
  function combatRosterHash(mons, filterFn = null) {
    const rows = [];
    for (const m of mons || []) {
      if (!m || (filterFn && !filterFn(m))) continue;
      rows.push(`${m.u}:${m.i}:${m.l}:${m.r || 0}:${m.s ? 1 : 0}:${tasteToken(m.taste)}:${banToken(m.b)}`);
    }
    rows.sort();
    return RNG.hash64(rows.join(';'));
  }

  function borrowedPoolHash(snap) {
    const rows = [];
    for (const m of snap?.borrowedMons || []) {
      if (!m) continue;
      rows.push(`${m.u}:${m.i}:${m.l}:${m.r || 0}:${m.s ? 1 : 0}:${m.friendshipLevel}:${m.unlocked ? 1 : 0}:${tasteToken(m.taste)}`);
    }
    rows.sort();
    return RNG.hash64(rows.join(';'));
  }

  function shinyDexHash(snap) {
    const arr = Array.isArray(snap?.dexShiny) ? snap.dexShiny.slice().map(Number).sort((a, b) => a - b) : [];
    return RNG.hash64(arr.join(','));
  }

  function candyStockToken(snap) {
    const it = snap?.items || {};
    const keys = ['rare-candy', 'exp-candy-big', 'exp-candy-xl', 'exp-candy-m', 'exp-candy-s'];
    return keys.map(k => `${k}:${Math.max(0, Math.floor(+it[k] || 0))}`).join(',');
  }

  function gemStockToken(snap) {
    const gems = snap?.under?.gems || {};
    return Object.keys(gems).sort().filter(k => +gems[k] > 0).map(k => `${k}:${Math.floor(+gems[k])}`).join(',');
  }

  function isCandyUsable(m) {
    return (!m.w || m.w === 'box' || m.w === 'team') && !m.link89;
  }

  function isBlocUsable(m) {
    return (!m.w || m.w === 'box' || m.w === 'team' || m.w === 'candy') && !m.link89;
  }

  function isUnderUsable(m) {
    return (!m.w || m.w === 'box' || m.w === 'team') && !m.link89;
  }

  function isTowerUsable(m) {
    return (!m.w || m.w === 'box' || m.w === 'team' || m.w === 'candy' || /^under\d+$/.test(m.w)) && !m.link89 && !m.towerLocked;
  }

  /**
   * Computes a fine-grained domain fingerprint strictly isolated from volatile save fields.
   */
  function domainFingerprint(domain, snap, params = {}) {
    if (!snap) return `${CACHE_VERSION}|${domain}|nosnap`;
    const owner = ownerToken(snap);
    const day = params.day || snap.today || RNG.parisDate();

    switch (domain) {
      case 'candy': {
        const type = params.type || 'normal';
        const mode = params.mode || 'todayLight';
        const trials = params.trials || (mode === 'deep' ? 32 : 12);
        const autoSw = (params.autoSwitch ?? snap.autoSwitch) !== false ? 1 : 0;
        const roster = combatRosterHash(snap.mons, isCandyUsable);
        return `${CACHE_VERSION}|cf|${owner}|${day}|${type}|${mode}:${trials}|sw:${autoSw}|sh:${shinyDexHash(snap)}|r:${roster}`;
      }
      case 'pokeblock': {
        const bid = +(params.bid ?? params.boss ?? 377);
        const taste = params.taste || 'atk';
        const attempt = +(params.attempt || 1);
        const roster = combatRosterHash(snap.mons, isBlocUsable);
        return `${CACHE_VERSION}|bloc|${owner}|${day}|${bid}|${taste}|a:${attempt}|sh:${shinyDexHash(snap)}|r:${roster}`;
      }
      case 'underground': {
        const goal = params.goal || snap.ugGoal || 'legend';
        const sent = +(snap.under?.sent || 0);
        const next = JSON.stringify(params.themes || snap.under?.next || snap.under?.shown || []);
        const used = Object.keys(snap.under?.used || {}).filter(k => snap.under.used[k]).sort().join(',');
        const activeSlots = (snap.under?.slots || []).filter(s => s.rc == null).map(s => `${s.bay}:${s.theme}:${s.fb || 0}:${(s.mons || []).join(',')}`).join('|');
        const roster = combatRosterHash(snap.mons, isUnderUsable);
        const lent = borrowedPoolHash(snap);
        return `${CACHE_VERSION}|ug|${owner}|${day}|${goal}|s:${sent}|nx:${RNG.hash64(next)}|u:${RNG.hash64(used)}|sl:${RNG.hash64(activeSlots)}|f:${lent}|sh:${shinyDexHash(snap)}|r:${roster}`;
      }
      case 'raid': {
        const reg = params.region || params.reg || 'kanto';
        const bid = +(params.bid || 0);
        const roster = combatRosterHash(snap.mons, isUnderUsable);
        const lent = borrowedPoolHash(snap);
        return `${CACHE_VERSION}|raid|${owner}|${day}|${reg}|${bid}|f:${lent}|sh:${shinyDexHash(snap)}|r:${roster}`;
      }
      case 'boss': {
        const bid = +(params.bid || 150);
        const tier = +(params.tier ?? snap.cur?.elite ?? 0);
        const chroma = params.chroma ? 1 : 0;
        const wx = params.weather || '';
        const night = params.night ? 1 : 0;
        const roster = combatRosterHash(snap.mons, isUnderUsable);
        const lent = borrowedPoolHash(snap);
        return `${CACHE_VERSION}|boss|${owner}|${bid}|t:${tier}:${chroma}|w:${wx}:${night}|f:${lent}|sh:${shinyDexHash(snap)}|r:${roster}`;
      }
      case 'tower': {
        const week = params.week || RNG.towerWeekKey();
        const autoSw = (params.autoSwitch ?? snap.autoSwitch) !== false ? 1 : 0;
        const sub = params.sub || 'sim';
        const target = params.targetFloor || '';
        const roster = combatRosterHash(snap.mons, isTowerUsable);
        const candies = sub === 'lowestCandy' ? candyStockToken(snap) : '';
        return `${CACHE_VERSION}|tw|${sub}|${owner}|${week}|sw:${autoSw}|tg:${target}|c:${RNG.hash64(candies)}|sh:${shinyDexHash(snap)}|r:${roster}`;
      }
      case 'cultivation': {
        const tab = params.tab || 'underground';
        const roster = combatRosterHash(snap.mons, m => !m.link89);
        const stock = RNG.hash64(candyStockToken(snap) + '|' + gemStockToken(snap));
        const lent = tab === 'underground' ? borrowedPoolHash(snap) : '';
        return `${CACHE_VERSION}|cult|${tab}|${owner}|${day}|st:${stock}|f:${lent}|sh:${shinyDexHash(snap)}|r:${roster}`;
      }
      case 'candyLine': {
        const reserve = +(params.reserveRare || 0);
        const cap = +(params.cap || snap.story?.unlocked || 100);
        const stock = RNG.hash64(candyStockToken(snap) + '|' + gemStockToken(snap));
        // Deliberately excludes intra-level `x` so battle XP ticks never recompute lines!
        const unmaxed = (snap.mons || [])
          .filter(m => m && m.l < 100 && !m.link89)
          .map(m => `${m.u}:${m.i}:${m.l}:${m.r || 0}:${m.s ? 1 : 0}:${m.fav ? 1 : 0}:${m.w || 'box'}`)
          .sort()
          .join(';');
        return `${CACHE_VERSION}|green|${owner}|cap:${cap}|res:${reserve}|st:${stock}|m:${RNG.hash64(unmaxed)}`;
      }
      case 'snipe': {
        const mode = params.mode || 'default';
        const wildN = Math.max(0, Math.floor(+snap.wildN || 0));
        const hourSlot = params.hourSlot ?? Math.floor((params.now || Date.now()) / 3600000);
        const queueSig = RNG.hash64(JSON.stringify(params.reservations || []));
        const ownedMonsShiny = (snap.mons || []).filter(m => m && m.s).map(m => m.i).sort((a, b) => a - b).join(',');
        return `${CACHE_VERSION}|snipe|${owner}|${mode}|n:${wildN}|h:${hourSlot}|u:${snap.story?.unlocked || 0}|sh:${shinyDexHash(snap)}:${RNG.hash64(ownedMonsShiny)}|q:${queueSig}`;
      }
      default: {
        const roster = combatRosterHash(snap.mons);
        return `${CACHE_VERSION}|${domain}|${owner}|${day}|${RNG.hash64(JSON.stringify(params))}|r:${roster}`;
      }
    }
  }

  function keyForAction(action, payload = {}) {
    const snap = payload.snap || payload.snapshot || null;
    const A = ACTIONS?.ACTIONS || {};
    if (action === A.COMPUTE_CANDY_LIGHT) return domainFingerprint('candy', snap, { ...payload, mode: 'todayLight', trials: payload.trials || 12 });
    if (action === A.COMPUTE_CANDY_DEEP) return domainFingerprint('candy', snap, { ...payload, mode: 'deep', trials: payload.trials || 32 });
    if (action === A.COMPUTE_CANDY_AVG) return `${CACHE_VERSION}|cfAvg|${payload.type || 'all'}|${payload.maxDex || 721}|${payload.scope || 'obtainable'}`;
    if (action === A.COMPUTE_BLOC_GRAD) return `${CACHE_VERSION}|blocGrad|${payload.scope || 'obtainable'}`;
    if (action === A.COMPUTE_BLOC_TODAY) return domainFingerprint('pokeblock', snap, payload);
    if (action === A.COMPUTE_UG_SOLVE) return domainFingerprint('underground', snap, payload);
    if (action === A.COMPUTE_RAID_DAILY) return domainFingerprint('raid', snap, payload);
    if (action === A.COMPUTE_BOSS_SOLVE) return domainFingerprint('boss', snap, payload);
    if (action === A.COMPUTE_TOWER_SIM) return domainFingerprint('tower', snap, { ...payload, sub: 'sim' });
    if (action === A.COMPUTE_TOWER_CANDY) return domainFingerprint('tower', snap, { ...payload, sub: 'lowestCandy' });
    if (action === A.COMPUTE_CULTIVATION) return domainFingerprint('cultivation', snap, payload);
    if (action === A.COMPUTE_SMART_CANDY) return domainFingerprint('candyLine', snap, payload);
    if (action === A.COMPUTE_SNIPE_PLAN) return domainFingerprint('snipe', snap, payload);
    return domainFingerprint(action, snap, payload);
  }

  function createResultCache(options = {}) {
    const maxEntries = options.maxEntries || 256;
    const mem = new Map();
    let hits = 0;
    let misses = 0;
    let computes = 0;
    let dbPromise = null;

    function openIdb() {
      if (options.disableIdb || typeof indexedDB === 'undefined') return Promise.resolve(null);
      if (dbPromise) return dbPromise;
      dbPromise = new Promise((resolve) => {
        try {
          const req = indexedDB.open(IDB_NAME, 1);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(IDB_STORE)) {
              db.createObjectStore(IDB_STORE, { keyPath: 'key' });
            }
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(null);
        } catch (_) {
          resolve(null);
        }
      });
      return dbPromise;
    }

    function touchMem(key, entry) {
      mem.delete(key);
      mem.set(key, entry);
      while (mem.size > maxEntries) {
        const oldest = mem.keys().next().value;
        mem.delete(oldest);
      }
    }

    function getSync(key) {
      const entry = mem.get(key);
      if (!entry) {
        misses++;
        return undefined;
      }
      hits++;
      touchMem(key, entry);
      return typeof structuredClone === 'function' ? structuredClone(entry.value) : entry.value;
    }

    async function get(key) {
      const entry = mem.get(key);
      if (entry) {
        hits++;
        touchMem(key, entry);
        return typeof structuredClone === 'function' ? structuredClone(entry.value) : entry.value;
      }
      const db = await openIdb();
      if (db) {
        const idbEntry = await new Promise((resolve) => {
          try {
            const tx = db.transaction(IDB_STORE, 'readonly');
            const req = tx.objectStore(IDB_STORE).get(key);
            req.onsuccess = () => resolve(req.result || null);
            req.onerror = () => resolve(null);
          } catch (_) {
            resolve(null);
          }
        });
        if (idbEntry && idbEntry.value !== undefined) {
          hits++;
          touchMem(key, idbEntry);
          return typeof structuredClone === 'function' ? structuredClone(idbEntry.value) : idbEntry.value;
        }
      }
      misses++;
      return undefined;
    }

    async function set(key, value) {
      const cloned = typeof structuredClone === 'function' ? structuredClone(value) : value;
      const entry = { key, value: cloned, at: Date.now() };
      touchMem(key, entry);
      const db = await openIdb();
      if (db) {
        await new Promise((resolve) => {
          try {
            const tx = db.transaction(IDB_STORE, 'readwrite');
            tx.objectStore(IDB_STORE).put(entry);
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => resolve(false);
          } catch (_) {
            resolve(false);
          }
        });
      }
      return cloned;
    }

    function setSync(key, value) {
      const cloned = typeof structuredClone === 'function' ? structuredClone(value) : value;
      const entry = { key, value: cloned, at: Date.now() };
      touchMem(key, entry);
      return cloned;
    }

    async function getOrCompute(domain, snap, params, computeFn) {
      const key = domainFingerprint(domain, snap, params);
      const existing = await get(key);
      if (existing !== undefined) {
        return { key, cached: true, result: existing };
      }
      computes++;
      const computed = await computeFn(key);
      await set(key, computed);
      return { key, cached: false, result: computed };
    }

    function getOrComputeSync(domain, snap, params, computeFn) {
      const key = domainFingerprint(domain, snap, params);
      const existing = getSync(key);
      if (existing !== undefined) {
        return { key, cached: true, result: existing };
      }
      computes++;
      const computed = computeFn(key);
      setSync(key, computed);
      return { key, cached: false, result: computed };
    }

    async function clear(domainPrefix = null) {
      if (!domainPrefix) {
        mem.clear();
      } else {
        const needle = `|${domainPrefix}|`;
        for (const k of [...mem.keys()]) {
          if (k.includes(needle)) mem.delete(k);
        }
      }
      const db = await openIdb();
      if (db && !domainPrefix) {
        await new Promise((resolve) => {
          try {
            const tx = db.transaction(IDB_STORE, 'readwrite');
            tx.objectStore(IDB_STORE).clear();
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => resolve(false);
          } catch (_) {
            resolve(false);
          }
        });
      }
    }

    function stats() {
      return { size: mem.size, hits, misses, computes };
    }

    function resetStats() {
      hits = 0;
      misses = 0;
      computes = 0;
    }

    return {
      get,
      getSync,
      set,
      setSync,
      has: key => mem.has(key),
      getOrCompute,
      getOrComputeSync,
      clear,
      stats,
      resetStats,
      domainFingerprint,
      keyForAction
    };
  }

  const defaultInstance = createResultCache();
  return Object.freeze({
    ...defaultInstance,
    CACHE_VERSION,
    createResultCache,
    domainFingerprint,
    keyForAction,
    combatRosterHash,
    borrowedPoolHash,
    shinyDexHash
  });
});

;
/* --- MODULE: core/stats-candy.js --- */
/**
 * Poke'Catch Planner v4.0.0 — Exact Stats, Taste, Duplicate-Catch XP, Graduation Filter,
 * Carry Exclusion & Floating Smart Candy Line Calculator
 * Pure deterministic math aligned 100% to Poke'Catch v0.6.30 / v0.6.31.
 */
(function (root, factory) {
  const slim = (typeof module === 'object' && module.exports) ? require('./save-slim.js') : root.PCP_SAVE_SLIM;
  const api = factory(slim);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_STATS_CANDY = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (SLIM) {
  'use strict';

  const YELLOW_LINES = Object.freeze([98, 91, 85, 79, 73, 67]);
  const RED_LINES = Object.freeze([100, 100, 96, 89, 83, 77]);
  const FLOOR_LINES = Object.freeze([82, 76, 70, 65, 60, 55]);
  const REGION_XP = Object.freeze({ kanto: 1.0, johto: 1.25, hoenn: 1.25, sinnoh: 1.35, unova: 1.35, kalos: 1.35 });
  const CANDY_GROWTH = Math.pow(Math.pow(40, 1 / 13), 1 / 8);
  const CANDY_BASE = Float64Array.from({ length: 101 }, (_, lv) =>
    lv < 1 ? 0 : Math.floor(0.8 * Math.pow(lv, 2.4) + 10) * Math.pow(CANDY_GROWTH, Math.max(0, lv - 10)) * 3
  );

  const CHAPTER_CAPS = Object.freeze([
    20,24,30,38,46,54,62,70,75,83,88,93,95,100,18,24,30,38,46,54,0,62,66,70,75,83,88,93,95,100,100,
    18,22,27,32,37,42,47,52,57,62,67,72,83,88,93,95,100,18,22,27,32,37,42,47,52,57,62,67,72,83,88,93,95,100,100,
    18,22,27,32,38,43,48,55,58,63,70,83,88,93,95,100,100,100,18,22,27,32,37,42,47,52,57,62,67,72,83,88,93,95,100,100
  ]);

  const TASTE_RULE = Object.freeze({ MAX: 25, CAP: 0.2, LIN: 0.4, DISLIKE: 0.2, RAISED: 2 });
  const DUP_XP_CONST = Object.freeze({ MARGIN: 10, GAP_POW: 1.5, BASE_REF: 60, CANDY_LEVEL_SHARE: 3 });

  function tasteGain(points) {
    const o = Math.min(Math.max(+points || 0, 0), TASTE_RULE.MAX) / TASTE_RULE.MAX;
    return TASTE_RULE.CAP * ((1 - TASTE_RULE.LIN) * (1 - Math.pow(1 - o, 2)) + TASTE_RULE.LIN * o);
  }

  function tasteStatMult(taste, statKey) {
    if (!taste || statKey === 'hp') return 1;
    const up = +(taste.up?.[statKey] || 0);
    const dislike = taste.h === statKey ? TASTE_RULE.DISLIKE : 0;
    return 1 + (up > 0 ? tasteGain(up) : 0) - dislike;
  }

  /**
   * Determines the recommended primary offensive/preferred flavor for a species.
   */
  function recommendedTasteStat(mon, data = {}) {
    const id = +(mon?.i ?? mon?.id ?? 0);
    const fromTable = data?.taste?.by?.[id]?.up;
    if (fromTable) return fromTable;
    const baseStats = data?.bloc?.sp?.[id]?.[0] || data?.species?.sp?.[id]?.stats;
    if (Array.isArray(baseStats)) {
      return (baseStats[1] || 0) >= (baseStats[3] || 0) ? 'atk' : 'spa';
    }
    if (baseStats && typeof baseStats === 'object') {
      return (+baseStats.atk || 0) >= (+baseStats.spa || 0) ? 'atk' : 'spa';
    }
    return 'atk';
  }

  function isTasteMaxed(mon, data = {}, explicitStat = null) {
    if (!mon || !mon.taste || !mon.taste.up) return false;
    const maxPts = +(data?.taste?.rules?.MAX || TASTE_RULE.MAX);
    const targetStat = explicitStat || recommendedTasteStat(mon, data);
    if (mon.taste.h === targetStat) {
      // If recommended stat is hated, check if any primary offensive/speed taste is capped at 25
      const raised = Object.entries(mon.taste.up).filter(([, v]) => +v >= maxPts - 1e-6);
      return raised.length >= 1;
    }
    return (+(mon.taste.up[targetStat] || 0)) >= maxPts - 1e-6;
  }

  /**
   * Strictly identifies graduated Pokémon: Rank 5 + Lv100 + maxed recommended taste.
   * Must be excluded from cultivation rankings ("先培养谁").
   */
  function isGraduatedForCultivation(mon, data = {}, opts = {}) {
    if (!mon) return false;
    const rank = +(mon.r ?? mon.rank ?? 0);
    const level = +(mon.l ?? mon.level ?? 1);
    if (rank < 5 || level < 100) return false;
    return isTasteMaxed(mon, data, opts.targetTaste || null);
  }

  /**
   * Regional shiny dex bonus (+2% per 10% regional shiny dex completion, max +20%).
   * Borrowed friend mons use fixed SHINY_STAT_BONUS (+10%) when shiny.
   */
  function createShinyBonusContext(snap, speciesData) {
    const dexShiny = new Set((snap?.dexShiny || []).map(Number));
    for (const m of snap?.mons || []) {
      if (m && m.s && !m.borrowed) dexShiny.add(+m.i);
    }
    // Map collectible form shinies to base species ID for regional dex counter
    const baseHave = new Set();
    for (const id of dexShiny) {
      baseHave.add(id);
      if (SLIM?.baseOfId) baseHave.add(SLIM.baseOfId(id));
    }

    const regions = speciesData?.regions || null;
    const bonusByRegion = {};
    if (regions) {
      for (const [rk, info] of Object.entries(regions)) {
        const ids = info.ids || [];
        let count = 0;
        for (const id of ids) if (baseHave.has(+id)) count++;
        const step = ids.length ? Math.min(10, Math.floor((count * 10) / ids.length)) : 0;
        bonusByRegion[rk] = step * 0.02;
      }
    } else {
      for (const r of SLIM.REGION_RANGES) {
        const total = r.hi - r.lo + 1;
        let count = 0;
        for (let id = r.lo; id <= r.hi; id++) if (baseHave.has(id)) count++;
        const step = Math.min(10, Math.floor((count * 10) / total));
        bonusByRegion[r.key] = step * 0.02;
      }
    }

    function bonus(mon) {
      if (!mon || !(mon.s || mon.shiny)) return 0;
      if (mon.borrowed) return 0.10; // Official Game: non-mine shiny gets SHINY_STAT_BONUS (0.10)
      const reg = SLIM.regionOfDexId(mon.i ?? mon.id);
      return bonusByRegion[reg] ?? 0;
    }

    return { bonusByRegion, bonus, hasShinyId: id => dexShiny.has(+id) };
  }

  /**
   * Computes exact v0.6.31 card/combat stats (including borrowed friend `statMult` across ALL stats + HP).
   */
  function calcMonStats(mon, baseStatsArr, shinyBonus = 0, opts = {}) {
    const lv = Math.max(1, Math.min(100, Math.floor(+(opts.level ?? mon.l ?? mon.level ?? 1))));
    const rk = Math.max(0, Math.min(5, +(opts.fightRank ?? opts.rank ?? mon.r ?? mon.rank ?? 0)));
    const friendStatMult = +(opts.statMult ?? mon.statMult ?? 1) || 1;
    const scale = (1 + shinyBonus) * friendStatMult * Math.pow(1.15, rk);
    const taste = opts.taste !== undefined ? opts.taste : mon.taste;

    const hpBase = Math.floor((Math.floor((2 * baseStatsArr[0] * lv) / 100) + lv + 10) * scale);
    const calc = (idx, key) => Math.floor((Math.floor((2 * baseStatsArr[idx] * lv) / 100) + 5) * scale * tasteStatMult(taste, key));
    const hpLevelScale = Math.min(2.5, 1 + (1.5 * lv) / 100);
    const hpBoost = opts.inZoneNoBoost ? 1 : 1.1;
    const maxHp = Math.floor(hpBase * hpLevelScale * hpBoost * (+(mon.hpMult || 1)));

    return {
      hp: hpBase,
      maxHp,
      atk: calc(1, 'atk'),
      def: calc(2, 'def'),
      spa: calc(3, 'spa'),
      spd: calc(4, 'spd'),
      spe: calc(5, 'spe')
    };
  }

  /**
   * Exact v0.6.30 / v0.6.31 duplicate-catch XP formula (`DUP_XP_GAP_POW = 1.5`).
   */
  function calcDuplicateCatchXp({
    dupId,
    dupLevel,
    receiverLevel,
    caught = true,
    candies = 1,
    familyReceiverCount = 1,
    baseExpTable = {},
    familyIds = [],
    growthStartFn = null
  }) {
    const D = Math.max(1, Math.floor(+dupLevel || 1));
    const R = Math.max(1, Math.floor(+receiverLevel || 1));
    const baseXpAt = (L) => {
      const raw = Math.floor(0.8 * Math.pow(L, 2.4) + 10);
      const gStart = typeof growthStartFn === 'function' ? growthStartFn(L) : 1;
      return raw * gStart;
    };

    let amountBase;
    if (caught && D > R) {
      const dupBe = +(baseExpTable[dupId] || DUP_XP_CONST.BASE_REF);
      let maxFamilyBe = 0;
      for (const fid of familyIds) {
        const v = +(baseExpTable[fid] || 0);
        if (v > maxFamilyBe) maxFamilyBe = v;
      }
      if (!(maxFamilyBe > 0)) maxFamilyBe = Math.max(dupBe, DUP_XP_CONST.BASE_REF);
      const bt = Math.min(1, Math.sqrt(dupBe / maxFamilyBe));
      amountBase = Math.round(
        baseXpAt(R) * (1 + (Math.pow(D / R, DUP_XP_CONST.GAP_POW) - 1) * bt) * DUP_XP_CONST.CANDY_LEVEL_SHARE
      );
    } else {
      const Lprime = D > R ? D : Math.min(R, D + DUP_XP_CONST.MARGIN);
      amountBase = Math.round(baseXpAt(Math.max(1, Lprime)) * DUP_XP_CONST.CANDY_LEVEL_SHARE);
    }

    const nFam = Math.max(1, Math.floor(+familyReceiverCount || 1));
    const perMemberXp = Math.round((amountBase * Math.max(1, +candies || 1)) / nFam);
    return { amountBase, perMemberXp };
  }

  function resolveCandyRules(snap) {
    const travel = new Set(['kanto', ...(snap?.travelTo || [])]);
    let bestMult = 1.0;
    let region = 'kanto';
    for (const r of ['kalos', 'unova', 'sinnoh', 'hoenn', 'johto', 'kanto']) {
      if (travel.has(r) || (snap?.doneRegions || []).includes(r)) {
        region = r;
        bestMult = REGION_XP[r] || 1.0;
        break;
      }
    }
    const unlocked = Math.max(0, +(snap?.story?.unlocked ?? 100));
    const badges = new Set(snap?.story?.badges || []);
    let cap = 100;
    if (unlocked < 13 && !badges.has('Maître') && CHAPTER_CAPS[unlocked]) {
      cap = CHAPTER_CAPS[unlocked];
    }
    const amount = {
      big: Math.round(1e6 * 0.6 * bestMult),
      xl: Math.round(25e4 * 0.6 * bestMult),
      m: Math.round(15e3 * 0.6 * bestMult),
      s: Math.round(1e3 * 0.6 * bestMult)
    };
    return { region, mult: bestMult, cap, amount };
  }

  function levelUpXpCost(level, rank, rules) {
    const lv = Math.max(1, Math.min(99, Math.floor(+level || 1)));
    const rk = Math.max(0, Math.min(5, Math.floor(+rank || 0)));
    return Math.floor(CANDY_BASE[lv] * (rules?.mult || 1.35) * Math.pow(1.5, rk));
  }

  function xpNeededToLevel(mon, targetLevel, rules) {
    const cap = rules?.cap ?? 100;
    const tgt = Math.min(cap, Math.floor(+targetLevel || 100));
    const curLv = Math.max(1, Math.floor(+(mon.l ?? mon.level ?? 1)));
    const curXp = Math.max(0, +(mon.x ?? mon.xp ?? 0));
    const rk = Math.max(0, Math.min(5, Math.floor(+(mon.r ?? mon.rank ?? 0))));
    if (curLv >= tgt) return 0;
    let total = -curXp;
    for (let lv = curLv; lv < tgt; lv++) {
      total += levelUpXpCost(lv, rk, rules);
    }
    return Math.max(0, total);
  }

  /**
   * Computes minimum XP-candy & Rare-candy cost to raise `mon` to `targetLevel` (and optional `targetRank`).
   * Used by Battle Tower lowest-candy cultivation solver and green-line recipes.
   */
  function minCandyCostToTarget(mon, targetLevel, rules, stock = null, opts = {}) {
    const curLv = Math.max(1, Math.floor(+(mon.l ?? mon.level ?? 1)));
    const curXp = Math.max(0, +(mon.x ?? mon.xp ?? 0));
    const curRk = Math.max(0, Math.min(5, Math.floor(+(mon.r ?? mon.rank ?? 0))));
    const tgtRk = Math.max(curRk, Math.min(5, Math.floor(+(opts.targetRank ?? curRk))));
    const tgtLv = Math.max(1, Math.min(rules?.cap || 100, Math.floor(+targetLevel || 100)));

    const dose = { big: 0, xl: 0, m: 0, s: 0, rare: 0 };
    let totalXpEquivalent = 0;
    let gemsNeeded = 0;

    const stages = [];
    if (tgtRk === curRk) {
      if (curLv < tgtLv) stages.push({ fromLv: curLv, fromXp: curXp, toLv: tgtLv, rank: curRk });
    } else {
      if (curLv < 100) stages.push({ fromLv: curLv, fromXp: curXp, toLv: 100, rank: curRk });
      for (let r = curRk + 1; r < tgtRk; r++) {
        gemsNeeded += r;
        stages.push({ fromLv: 5, fromXp: 0, toLv: 100, rank: r });
      }
      gemsNeeded += tgtRk;
      stages.push({ fromLv: 5, fromXp: 0, toLv: tgtLv, rank: tgtRk });
    }

    const avail = stock ? {
      big: Math.max(0, Math.floor(+stock.big || 0)),
      xl: Math.max(0, Math.floor(+stock.xl || 0)),
      m: Math.max(0, Math.floor(+stock.m || 0)),
      s: Math.max(0, Math.floor(+stock.s || 0)),
      rare: opts.allowRare ? Math.max(0, Math.floor(+stock.rare || 0)) : 0
    } : null;

    let shortXp = 0;
    for (const st of stages) {
      let endXpLv = st.toLv;
      if (avail && avail.rare > 0 && st.toLv >= 92) {
        const useRare = Math.min(avail.rare, Math.max(0, st.toLv - Math.max(st.fromLv, 92)));
        avail.rare -= useRare;
        dose.rare += useRare;
        endXpLv -= useRare;
      }
      const needXp = xpNeededToLevel({ l: st.fromLv, x: st.fromXp, r: st.rank }, endXpLv, rules);
      totalXpEquivalent += needXp + (st.toLv - endXpLv) * levelUpXpCost(99, st.rank, rules);
      let rem = needXp;

      for (const k of ['big', 'xl', 'm', 's']) {
        const val = rules.amount[k];
        if (!(val > 0) || rem <= 0) continue;
        let n = k === 's' ? Math.ceil(rem / val) : Math.floor(rem / val);
        if (avail) n = Math.min(n, avail[k]);
        if (n > 0) {
          dose[k] += n;
          if (avail) avail[k] -= n;
          rem -= n * val;
        }
      }
      if (rem > 0) {
        // Use smallest available larger candy to cover remainder without leaving shortfall
        const coverKey = ['s', 'm', 'xl', 'big'].find(k => !avail || avail[k] > 0);
        if (coverKey) {
          dose[coverKey] += 1;
          if (avail) avail[coverKey] -= 1;
          rem = Math.max(0, rem - rules.amount[coverKey]);
        }
      }
      if (rem > 0) shortXp += rem;
    }

    const totalCandyCount = dose.big + dose.xl + dose.m + dose.s + dose.rare;
    // Normalized XL-equivalent candy units for exact minimum-cost comparison
    const xlUnit = rules.amount.xl || 1;
    const xlEquivalent = (
      dose.big * rules.amount.big +
      dose.xl * rules.amount.xl +
      dose.m * rules.amount.m +
      dose.s * rules.amount.s +
      dose.rare * levelUpXpCost(99, tgtRk, rules)
    ) / xlUnit;

    return {
      targetLevel: tgtLv,
      targetRank: tgtRk,
      dose,
      totalCandyCount,
      xlEquivalent: +xlEquivalent.toFixed(3),
      totalXpEquivalent,
      gemsNeeded,
      shortXp,
      affordable: shortXp === 0
    };
  }

  /**
   * Excludes the Carry / Driver Pokémon (车头) from Team page horizontal green-line ETA strip.
   */
  function excludeCarryDriver(partyMons, opts = {}) {
    if (!Array.isArray(partyMons) || !partyMons.length) return [];
    const carryUid = opts.carryUid != null ? String(opts.carryUid) : null;
    return partyMons.filter((m, idx) => {
      if (!m) return false;
      if (carryUid && String(m.u ?? m.uid) === carryUid) return false;
      const lv = +(m.l ?? m.level ?? 1);
      // Slot 0 at Lv100 or explicit one-carry-five lead slot is excluded
      if (idx === 0 && (lv >= 100 || opts.oneCarryFive)) return false;
      return lv < 100;
    });
  }

  /**
   * Floating Smart Candy Line Calculator ("智能浮动糖线")
   * Dynamically floats per-rank start-feeding lines `lines[0..5]` with the user's candy inventory mix,
   * especially 神奇糖果 (`rare-candy`) abundance vs scarcity and XP-candy pool vs active training demand.
   */
  function calculateFloatingCandyLine(snap, data = {}, opts = {}) {
    const rules = opts.rules || resolveCandyRules(snap);
    const items = snap?.items || {};
    const reserveRare = Math.max(0, Math.floor(+(opts.reserveRare ?? 0)));
    const rawRare = Math.max(0, Math.floor(+(items['rare-candy'] || 0)));
    const stock = {
      rare: Math.max(0, rawRare - reserveRare),
      rawRare,
      reserveRare,
      big: Math.max(0, Math.floor(+(items['exp-candy-big'] || 0))),
      xl: Math.max(0, Math.floor(+(items['exp-candy-xl'] || 0))),
      m: Math.max(0, Math.floor(+(items['exp-candy-m'] || 0))),
      s: Math.max(0, Math.floor(+(items['exp-candy-s'] || 0)))
    };

    const xpCandyPool =
      stock.big * rules.amount.big +
      stock.xl * rules.amount.xl +
      stock.m * rules.amount.m +
      stock.s * rules.amount.s;

    const teamSet = new Set((snap?.team || []).map(String));
    const partyMons = (snap?.team || [])
      .map(u => (snap?.mons || []).find(m => String(m.u) === String(u)))
      .filter(Boolean);
    const passengers = excludeCarryDriver(partyMons, opts);

    // Count active high-value training candidates (passengers + high-rank/fav box trainees)
    const trainees = (snap?.mons || []).filter(m => {
      if (!m || m.l >= 100 || m.link89) return false;
      if (teamSet.has(String(m.u))) return true;
      if (m.w === 'box' && (m.fav || (m.r || 0) >= 2)) return true;
      return false;
    });
    const demand = Math.max(1, opts.demand || passengers.length || Math.min(6, trainees.length) || 1);

    // Classify Rare Candy abundance vs scarcity
    const rarePerMon = stock.rare / demand;
    const rareRegime = stock.rare === 0
      ? 'empty'
      : rarePerMon >= 14 || stock.rare >= 60
      ? 'abundant'
      : rarePerMon >= 5 || stock.rare >= 20
      ? 'balanced'
      : 'scarce';

    const lines = YELLOW_LINES.map((yellow, rank) => {
      const red = RED_LINES[rank];
      const floor = FLOOR_LINES[rank];

      if (stock.rare === 0 && xpCandyPool === 0) {
        return red;
      }

      const tailLevels = Math.max(1, 100 - yellow);
      const tailXp = xpNeededToLevel({ l: yellow, x: 0, r: rank }, 100, rules) || 1;
      // Value of available Rare Candies in Rank-adjusted tail XP units + XP candy pool
      const rareXpValue = (stock.rare / demand) * (tailXp / tailLevels) * 1.15;
      const xpPerMon = xpCandyPool / demand;
      const coverageRatio = (rareXpValue + xpPerMon) / tailXp;

      let line;
      if (coverageRatio >= 1.0) {
        // Abundant candies (especially Rare Candy): float line DOWN toward floor so player feeds & finishes earlier
        const extra = Math.min(1, Math.log2(coverageRatio + 1) / 2.2);
        const rareBoost = Math.min(6, Math.floor(rarePerMon / 4));
        line = Math.round(yellow - extra * (yellow - floor) - rareBoost * 0.5);
      } else {
        // Scarce candies: float line UP toward red/100 to conserve Rare Candies for 96->100 tail
        const scarcity = 1 - coverageRatio;
        line = Math.round(yellow + scarcity * (red - yellow));
      }

      // If Rare Candies alone can directly finish from `100 - floor(rarePerMon)`, never require higher than that when XP candies are zero
      if (xpCandyPool === 0 && stock.rare > 0) {
        line = Math.max(floor, 100 - Math.floor(rarePerMon));
      }
      // If Rare Candies are completely 0, line is bounded by what XP candies can cover to 100
      if (stock.rare === 0 && xpCandyPool > 0) {
        let lo = floor, hi = 100;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (xpNeededToLevel({ l: mid, x: 0, r: rank }, 100, rules) <= xpPerMon) hi = mid;
          else lo = mid + 1;
        }
        line = Math.max(line, lo);
      }

      return Math.max(floor, Math.min(100, line));
    });

    // Build passenger ETA & feeding recipes (strictly excluding carry driver!)
    const xpRateBase = +(data?.xp?.rate_base || 180000);
    const passengerRows = passengers.map((m) => {
      const slotIdx = partyMons.indexOf(m);
      const rk = Math.max(0, Math.min(5, Math.floor(+m.r || 0)));
      const greenLine = lines[rk];
      const xpToGreen = m.l >= greenLine ? 0 : xpNeededToLevel(m, greenLine, rules);
      const isBuddy = snap?.buddy && String(snap.buddy) === String(m.u);
      const hourlyXp = xpRateBase * (rules.mult / 1.35) * (isBuddy ? 1.3 : 1);
      const etaHours = xpToGreen > 0 ? +(xpToGreen / Math.max(1, hourlyXp)).toFixed(3) : 0;
      const startLv = Math.max(m.l, greenLine);
      const recipe = minCandyCostToTarget(
        { l: startLv, x: startLv === m.l ? m.x : 0, r: rk },
        100,
        rules,
        stock,
        { allowRare: true }
      );
      return {
        uid: m.u,
        id: m.i,
        shiny: !!m.s,
        slot: slotIdx,
        level: m.l,
        rank: rk,
        greenLine,
        reachedGreen: m.l >= greenLine,
        xpToGreen,
        etaHours,
        etaMinutes: Math.ceil(etaHours * 60),
        doseFromGreen: recipe.dose
      };
    });

    return {
      lines,
      yellowBaseline: [...YELLOW_LINES],
      redBaseline: [...RED_LINES],
      rareRegime,
      demand,
      stock,
      xpCandyPool,
      rules,
      passengers: passengerRows
    };
  }

  return Object.freeze({
    YELLOW_LINES,
    RED_LINES,
    FLOOR_LINES,
    REGION_XP,
    TASTE_RULE,
    DUP_XP_CONST,
    tasteGain,
    tasteStatMult,
    recommendedTasteStat,
    isTasteMaxed,
    isGraduatedForCultivation,
    createShinyBonusContext,
    calcMonStats,
    calcDuplicateCatchXp,
    resolveCandyRules,
    levelUpXpCost,
    xpNeededToLevel,
    minCandyCostToTarget,
    excludeCarryDriver,
    calculateFloatingCandyLine
  });
});

;
/* --- MODULE: core/trade-advisor.js --- */
// Offline NPC board model, 0.6.29. Only the species and appearance time are
// simulated. The board cannot establish a real trade, a fee or a receipt.
'use strict';
function sequence221(key){
  let n=2166136261;
  for(let i=0;i<key.length;i++)n=Math.imul(n^key.charCodeAt(i),16777619);
  return ()=>{
    n=(n+0x6d2b79f5)|0;
    let x=Math.imul(n^(n>>>15),n|1);
    x^=x+Math.imul(x^(x>>>7),x|61);
    return ((x^(x>>>14))>>>0)/4294967296;
  };
}
function climate221(hour){
  if(hour===Date.UTC(2026,11,19,15)/3600000)return 3;
  let r=sequence221('mood:'+hour)();
  for(const [j,p] of [.15,.6,.2,.05].entries()){if(r<p)return j;r-=p}
  return 1;
}
function weighted221(ids,weight){
  if(!ids.length)return null;
  let total=0;
  const ends=ids.map(id=>total+=weight(id));
  return random=>{
    const x=random()*total;
    let lo=0,hi=ids.length-1;
    while(lo<hi){const mid=(lo+hi)>>>1;if(ends[mid]<x)lo=mid+1;else hi=mid}
    return ids[lo];
  };
}
function schedule221(S,data,market,now,minutes=180){
  if(!S?.trainer?.id||!S.dex||!Array.isArray(S.mons)||S.link)
    throw Error(S?.link?'跨区连接中，暂不推算分区报价':'请先同步训练家、盒子与图鉴');
  const {score,forms}=market,{sp}=data,tiers=data.market72.tiers;
  const base=id=>sp[id]?.b||id,normal=id=>S.dex[id]?.n===1||S.dex[base(id)]?.n===1;
  const known=new Set();
  for(const [id,d] of Object.entries(S.dex))if(d?.shiny){known.add(+id);known.add(base(+id))}
  const wanted=(S.tradeWish||[]).filter(w=>w&&(score[w.id]||forms[base(w.id)]?.includes(w.id)));
  const quests=new Set([442,479,47901,47902,47903,47904,47905,636,637,610,611,612,17201]);
  const team=new Set(S.team||[]),standing=S.mons.filter(m=>team.has(m.uid)&&m.hp!==0);
  const held=new Set(),bright=new Set();
  for(const m of [...S.mons,...(S.pension?.mons||[]).map(x=>x.mon)]){
    if(!m||m.fav||m.id===17201||m.shiny&&m.id===132||m===standing[0]&&standing.length===1||
      quests.has(m.id)&&S.dex[m.id]?.n!==1||!score[base(m.id)]||m.id!==base(m.id)&&!forms[base(m.id)]?.includes(m.id))continue;
    held.add(m.id);if(m.shiny)bright.add(m.id);
  }
  const ids=Object.keys(score).map(Number),sorted=ids.slice().sort((x,y)=>score[y]-score[x]);
  const median=sorted[sorted.length-1-(sorted.length>>1)],hot=Math.round(ids.length*.1);
  const density={};
  sorted.forEach((id,i)=>density[id]=i<hot?14-7*i/(hot-1):Math.min(10,5*Math.pow(score[median]/score[id],.8)));
  const per=ids.reduce((sum,id)=>sum+density[id],0)/90;
  const draw=weighted221(ids,id=>density[id]);
  const bins=[0,1,2].map(t=>{
    const group=ids.filter(id=>tiers[id]===t),seen=group.filter(id=>known.has(id));
    const all=weighted221(group,id=>score[id]);
    return {all,missing:weighted221(group.filter(id=>!held.has(id)),id=>score[id])||all,
      box:[...held].filter(id=>tiers[id]===t),shiny:[...bright].filter(id=>tiers[id]===t),
      accept:.1*Math.max(.15,seen.length/group.length),
      lack:weighted221(group.filter(id=>!known.has(id)),id=>score[id]),registered:weighted221(group.filter(normal),id=>density[id]),
      duplicates:seen.filter(normal)};
  });
  const until=now+minutes*60000,rows=[],hours=[],uid=S.trainer.id;
  const pick=(a,r)=>a[Math.floor(r()*a.length)];
  for(let h=Math.floor(now/3600000);h*3600000<until;h++)hours.push({at:h*3600000,level:climate221(h)});
  for(let minute=Math.floor(now/60000);minute*60000<until;minute++){
    const level=hours[Math.floor(minute/60)-Math.floor(now/3600000)].level;
    const boost=[.3,1,2,3][level];
    function one(r,index,id,wish){
      const t=tiers[base(id)],b=bins[t];if(!b)return;
      if(id===666)id=pick(forms[666],r);
      const family=base(id),box=b.box.filter(x=>x!==family);
      // The request side consumes draws even when it will not be shown.
      let ask=box.length&&r()<.1?pick(box,r):b.missing(r);
      for(let n=0;n<6&&ask===family;n++)ask=(n<3?b.missing:b.all)(r);
      const variants=forms[family],key=minute+':'+index;
      const form=variants&&sequence221('form:'+key+':'+family);
      if(form&&family!==666&&(!wish||wish.id===family))id=pick(variants,form);
      const swap=!!form&&form()<.5;
      if(!swap&&ask===family)return;
      const at=minute*60000+Math.floor(r()*60000),life=Math.min(240,1-Math.log(1-r())*90);
      const shiny=wish?!!wish.shiny:r()<.2;
      r(); // level
      if(at<now||at>=until)return;
      let mystery=false;
      if(shiny){
        const tag=key+':'+id,acc=sequence221('sacc:'+tag),any=!swap&&sequence221('any:'+tag)()<.3;
        const stock=swap?variants.filter(x=>x!==id&&b.shiny.includes(x)):b.shiny.filter(x=>x!==family);
        const possible=any||stock.length>0;
        const accepted=acc()<b.accept*boost&&possible;
        const duplicate=!accepted&&!swap&&!wish&&b.duplicates.length>1&&acc()<.08*boost&&possible;
        if(accepted||duplicate){if(!any)ask=pick(stock,acc)}
        else if(!swap||!variants.some(x=>x!==id&&!known.has(x))){
          if(swap)ask=family;
          if(b.lack)for(let n=0;n<6&&(n===0||base(ask)===family);n++)ask=b.lack(acc);
          if(base(ask)===family)return;
        }
        mystery=!swap&&!wish&&!duplicate&&!(accepted&&any)&&sequence221('myst:'+tag)()<.02;
        if(!swap&&!wish&&!mystery){
          const lack=sequence221('lack:'+key);
          if(accepted&&!normal(id)&&b.registered){
            let next=b.registered(lack);
            for(let n=0;n<6&&next===base(ask);n++)next=b.registered(lack);
            const options=(forms[next]||[]).filter(normal);
            if(options.length)next=pick(options,lack);
            if(any||base(next)!==base(ask))id=next;
          }
          if(duplicate){
            const list=b.duplicates.filter(x=>x!==base(ask)&&x!==family);
            if(list.length)id=pick(list,lack);
          }
        }
      }
      rows.push({at,end:Math.floor(at+60000*life),tier:t,id:mystery?0:id,shiny,wish:!!wish,
        missing:!mystery&&(shiny?!known.has(id):!normal(id))});
    }
    const r=sequence221('world:'+minute+':'+uid),count=Math.floor(per)+(r()<per%1?1:0);
    for(let i=0;i<count;i++)one(r,i,draw(r));
    for(const w of wanted){
      const suffix=w.id+(w.shiny?'s':''),wr=sequence221('wish:'+minute+'|'+suffix+':'+uid);
      if(wr()<.032*(w.shiny?.2:1))one(wr,'w'+suffix,w.id,w);
    }
  }
  return {now,until,hours,rows:rows.sort((a,b)=>a.at-b.at)};
}
globalThis.PCP_TRADE_ADVISOR={schedule221,climate221};
if(typeof module!=='undefined'&&module.exports)module.exports={schedule221,climate221};

;
/* --- MODULE: core/casino-slot-planner.js --- */
/**
 * Poke'Catch Planner v4.0.0 — Cross-`bet × lines` Deterministic Slot Lookahead & Quick-Stop Planner
 * Pure zero-DOM mathematical & timing core shared by `src/content/slot-turbo.js` and Node benchmarks.
 *
 * Verified directly from official `v0.6.31` (`@3118292`):
 *   - Bucket key: `ct = "${bet}x${lines}"`, cursor `wt = sq[ct] || 0`, `sq[ct] = wt + 1`
 *   - Reel stops: `[0, 1, 2].map(r => Math.min(19, Math.floor(fixedRoll("slot", "${ct}:${wt}", r) * 20)))`
 *   - Quick-Stop (`ds?.()`): clicking spin while `tt === true` cancels the `650ms / 330ms / 1700ms`
 *     per-reel wait timers (divided by game speed `Y()`), cutting spin wall-clock time to ~20–30%!
 *   - Also computes exact deterministic Pachinko Mystery (`mys`) & Coin Pusher Sky Drop (`pushsky`) badges.
 */
(function (root, factory) {
  const rng = (typeof module === 'object' && module.exports) ? require('./rng.js') : root.PCP_RNG;
  const api = factory(rng);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_SLOT_PLANNER = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (RNG) {
  'use strict';

  const CS_REELS = Object.freeze([
    Object.freeze('seven berry psy koki pika bar magneti berry psy koki seven pika magneti berry koki psy bar pika magneti berry'.split(' ')),
    Object.freeze('bar psy seven koki berry magneti pika koki psy bar berry magneti seven pika koki psy berry magneti pika koki'.split(' ')),
    Object.freeze('koki seven psy berry magneti pika bar koki psy berry magneti psy pika koki bar berry magneti psy pika koki'.split(' '))
  ]);

  // Official 5 paylines across 3x3 window: middle, top, bottom, diag-down, diag-up
  const CS_LINES = Object.freeze([
    Object.freeze([1, 1, 1]),
    Object.freeze([0, 0, 0]),
    Object.freeze([2, 2, 2]),
    Object.freeze([0, 1, 2]),
    Object.freeze([2, 1, 0])
  ]);

  const CS_PAY = Object.freeze({
    seven: 220,
    bar: 66,
    pika: 15,
    magneti: 12,
    psy: 10,
    koki: 8,
    berry: 6
  });

  const CS_BETS = Object.freeze([1, 5, 10, 50, 100, 250]);
  const CS_LINE_OPTIONS = Object.freeze([1, 3, 5]);
  const COIN_PRICE_MONEY = 833.3333333333334; // 2500 money per 3-line x1 spin (~833.33 per bet*line)
  const COST_PER_BET_LINE = 2500 / 3;

  // Naive reel wait durations in official `Hs()` before `ds?.()` quick-stop (ms at 1x speed)
  const NAIVE_REEL_WAIT_MS = Object.freeze([650, 330, 1700]); // Total 2680ms + ~140ms startup = 2820ms
  const QUICK_STOP_TAP_MS = Object.freeze([145, 75, 75]);     // Startup + 3 quick-stop taps + settle (~580ms total -> ~20.5% of naive!)

  const CS_MYS_TABLE = Object.freeze([
    ['exp-candy-s', 19], ['berry-oran', 17], ['berry-pecha', 9], ['cheri-berry', 8.5],
    ['exp-candy-m', 10], ['pinap-berry', 5], ['lansat-berry', 5], ['berry-sitrus', 5],
    ['stone', 4], ['golden-razz-berry', 3], ['nanab-berry', 3], ['enigma-berry', 3], ['rowap-berry', 3],
    ['rare-candy', 1], ['exp-candy-xl', 0.5], ['starf-berry', 1.5], ['belue-berry', 2.5]
  ]);

  const CS_ITEM_ZH = Object.freeze({
    'exp-candy-s': '经验糖S', 'exp-candy-m': '经验糖M', 'exp-candy-xl': '经验糖XL', 'exp-candy-big': '经验糖大',
    'rare-candy': '神奇糖果', 'berry-oran': '橙橙果', 'berry-pecha': '桃桃果', 'cheri-berry': '樱子果',
    'berry-sitrus': '文柚果', 'pinap-berry': '凰梨果', 'lansat-berry': '兰萨果', 'golden-razz-berry': '金蔓莓果',
    'nanab-berry': '蕉香果', 'enigma-berry': '谜芝果', 'rowap-berry': '嘉珍果', 'starf-berry': '星桃果',
    'belue-berry': '靛蓝果', 'fire-stone': '火之石', 'water-stone': '水之石', 'thunder-stone': '雷之石',
    'leaf-stone': '叶之石', 'moon-stone': '月之石', 'sun-stone': '日之石', 'shiny-stone': '光之石',
    'dusk-stone': '暗之石', 'dawn-stone': '觉醒之石', 'ice-stone': '冰之石', 'kings-rock': '王者之证',
    'metal-coat': '金属膜', 'dragon-scale': '龙之鳞片', 'prism-scale': '美丽鳞片',
    'deep-sea-tooth': '深海之牙', 'deep-sea-scale': '深海之鳞'
  });

  const CS_EVO_ITEMS = Object.freeze(['kings-rock', 'metal-coat', 'dragon-scale', 'prism-scale', 'deep-sea-tooth', 'deep-sea-scale']);
  const CS_GEM_TIERS = Object.freeze([0.6, 0.28, 0.1, 0.02]);
  const CS_GEM_TYPES = Object.freeze(['normal','fire','water','grass','electric','ice','fighting','poison','ground','flying','psychic','bug','rock','ghost','dragon','dark','steel','fairy']);
  const CS_TIER_ZH = Object.freeze(['普通', '罕见', '稀有', '传说']);
  const CS_TYPE_ZH = Object.freeze({
    normal:'一般',fire:'火',water:'水',grass:'草',electric:'电',ice:'冰',fighting:'格斗',poison:'毒',
    ground:'地面',flying:'飞行',psychic:'超能力',bug:'虫',rock:'岩石',ghost:'幽灵',dragon:'龙',dark:'恶',steel:'钢',fairy:'妖精'
  });

  function spinCostMoney(bet, lines = 3) {
    // Official slot cost: 2500 for 1x3; scales linearly with bet * (lines / 3) rounded to integer money
    return Math.round(bet * lines * COST_PER_BET_LINE);
  }

  /**
   * Evaluates a single deterministic spin in bucket `${bet}x${lines}` at cursor `wt`.
   */
  function evaluateSlotSpin(rollFn, bet, lines, wt) {
    const bucket = `${bet}x${lines}`;
    const key = `${bucket}:${wt}`;
    const stops = [
      Math.min(19, Math.floor(rollFn('slot', key, 0) * 20)),
      Math.min(19, Math.floor(rollFn('slot', key, 1) * 20)),
      Math.min(19, Math.floor(rollFn('slot', key, 2) * 20))
    ];

    const activeLines = Math.max(1, Math.min(CS_LINES.length, Math.floor(+lines || 3)));
    let multPayout = 0;
    let hasSeven = false;
    let hasBar = false;

    for (let li = 0; li < activeLines; li++) {
      const rows = CS_LINES[li];
      const a = CS_REELS[0][(stops[0] + rows[0]) % 20];
      const b = CS_REELS[1][(stops[1] + rows[1]) % 20];
      const c = CS_REELS[2][(stops[2] + rows[2]) % 20];
      if (a === b && b === c) {
        multPayout += CS_PAY[a] || 0;
        if (a === 'seven') hasSeven = true;
        else if (a === 'bar') hasBar = true;
      } else if (a === 'berry' && b === 'berry') {
        multPayout += 2;
      } else if (a === 'koki' && b === 'koki') {
        multPayout += 1;
      }
    }

    const coinsWon = multPayout * bet;
    const costMoney = spinCostMoney(bet, activeLines);
    return {
      bucket,
      bet,
      lines: activeLines,
      wt,
      stops,
      multPayout,
      coinsWon,
      costMoney,
      hasSeven,
      hasBar
    };
  }

  /**
   * Cross-`bet × lines` deterministic lookahead planner!
   * Because each `ct = "${bet}x${lines}"` bucket has its own independent cursor `sq[ct]`,
   * we cannot skip individual spins inside a bucket, BUT we CAN choose WHICH `(bet, lines)`
   * buckets to advance and how far to advance each prefix (`k = 1..horizon`) to maximize
   * net coins/cost & coins/second under the player's money budget!
   */
  function planOptimalCrossBucketSpins(snap, opts = {}) {
    const seed = snap?.seed || { since: '', id: '' };
    const key = opts.key || RNG.CS_HASH_KEY;
    const rollFn = RNG.mkRoll(key, seed.since, seed.id);

    const rawMoney = opts.money != null
      ? RNG.parseCompactNumber(opts.money)
      : Number.isFinite(+snap?.money)
      ? +snap.money
      : 0;
    const budgetPct = Math.max(1, Math.min(100, +(opts.budgetPct ?? 100)));
    const budgetMoney = Math.max(0, Math.floor((rawMoney || 0) * (budgetPct / 100)));

    const bets = Array.isArray(opts.bets) && opts.bets.length ? opts.bets : CS_BETS;
    const lineChoices = Array.isArray(opts.lineChoices) && opts.lineChoices.length ? opts.lineChoices : [3];
    const horizon = Math.max(4, Math.min(120, +(opts.horizon || 40)));
    const maxSpins = Math.max(1, Math.min(300, +(opts.maxSpins || 80)));
    const sqState = { ...(snap?.casino?.sq || opts.sq || {}) };
    const gameSpeed = Math.max(1, +(opts.gameSpeed || 1));

    // Precompute prefix tables for every (bet, lines) bucket
    const bucketPrefixes = [];
    for (const bet of bets) {
      for (const lines of lineChoices) {
        const bucket = `${bet}x${lines}`;
        const startWt = Math.max(0, Math.floor(+sqState[bucket] || 0));
        const prefixes = [];
        let cumCoins = 0;
        let cumCost = 0;
        let sevenHits = 0;
        let barHits = 0;
        for (let step = 1; step <= horizon; step++) {
          const sp = evaluateSlotSpin(rollFn, bet, lines, startWt + step - 1);
          cumCoins += sp.coinsWon;
          cumCost += sp.costMoney;
          if (sp.hasSeven) sevenHits++;
          if (sp.hasBar) barHits++;
          if (cumCost > budgetMoney) break;
          const coinsPer1kMoney = (cumCoins * 1000) / Math.max(1, cumCost);
          const quickTimeSec = (step * estimateSpinWallMs(true, gameSpeed)) / 1000;
          const coinsPerSec = cumCoins / Math.max(0.05, quickTimeSec);
          // Composite utility prioritizing high ROI (777 / BAR snipes on 50x/100x/250x!) and high throughput
          const utility = coinsPer1kMoney * (1 + Math.log10(Math.max(1, bet)) * 0.22) + (sevenHits > 0 ? 1.8 : 0) + (barHits > 0 ? 0.6 : 0);
          prefixes.push({
            bucket,
            bet,
            lines,
            startWt,
            steps: step,
            endWt: startWt + step,
            coinsOut: cumCoins,
            costMoney: cumCost,
            sevenHits,
            barHits,
            coinsPer1kMoney: +coinsPer1kMoney.toFixed(3),
            coinsPerSec: +coinsPerSec.toFixed(2),
            utility
          });
        }
        if (prefixes.length) {
          bucketPrefixes.push({ bucket, bet, lines, startWt, prefixes });
        }
      }
    }

    // Multiple-choice knapsack / greedy prefix frontier upgrade across independent buckets!
    // In each pass, pick the bucket prefix augmentation `(curK -> nextK)` with the highest marginal utility per cost/spin
    const chosenStepByBucket = new Map();
    let remMoney = budgetMoney;
    let remSpins = maxSpins;

    while (remMoney >= 2500 && remSpins > 0) {
      let bestUpgrade = null;
      let bestMarginalScore = -1;

      for (const bp of bucketPrefixes) {
        const curK = chosenStepByBucket.get(bp.bucket) || 0;
        const curPref = curK > 0 ? bp.prefixes[curK - 1] : { coinsOut: 0, costMoney: 0, sevenHits: 0, barHits: 0 };

        for (let idx = curK; idx < bp.prefixes.length; idx++) {
          const cand = bp.prefixes[idx];
          const dSteps = cand.steps - curK;
          const dCost = cand.costMoney - curPref.costMoney;
          if (dSteps <= 0 || dSteps > remSpins || dCost > remMoney) continue;

          const dCoins = cand.coinsOut - curPref.coinsOut;
          const dSeven = cand.sevenHits - curPref.sevenHits;
          const dBar = cand.barHits - curPref.barHits;

          const marginalYield = (dCoins * 1000) / Math.max(1, dCost);
          const speedWeight = 1 + Math.log10(Math.max(1, bp.bet)) * 0.28;
          const score = marginalYield * speedWeight + (dSeven > 0 ? 2.5 / dSteps : 0) + (dBar > 0 ? 0.8 / dSteps : 0);

          if (score > bestMarginalScore) {
            bestMarginalScore = score;
            bestUpgrade = { bucket: bp.bucket, targetK: cand.steps, dSteps, dCost };
          }
        }
      }

      // Stop advancing low-EV dry prefixes once budget has harvested positive/above-floor buckets, unless 0 spins picked yet
      if (!bestUpgrade) break;
      if (chosenStepByBucket.size > 0 && bestMarginalScore < 0.55) break;

      chosenStepByBucket.set(bestUpgrade.bucket, bestUpgrade.targetK);
      remMoney -= bestUpgrade.dCost;
      remSpins -= bestUpgrade.dSteps;
    }

    const picks = [];
    let totalCoins = 0;
    let totalCost = 0;
    let totalSpins = 0;
    let totalSevens = 0;
    let totalBars = 0;

    for (const bp of bucketPrefixes) {
      const k = chosenStepByBucket.get(bp.bucket) || 0;
      if (k <= 0) continue;
      const pref = bp.prefixes[k - 1];
      picks.push(pref);
      totalCoins += pref.coinsOut;
      totalCost += pref.costMoney;
      totalSpins += pref.steps;
      totalSevens += pref.sevenHits;
      totalBars += pref.barHits;
    }

    // Order execution highest-ROI / big-win snipe first!
    picks.sort((a, b) => b.coinsPer1kMoney - a.coinsPer1kMoney || b.bet - a.bet);

    // Baseline naive comparison: spending the same `totalCost` (or single flat highest affordable bucket) without cross-bucket lookahead
    const naiveBaseline = computeNaiveFlatBaseline(rollFn, sqState, totalCost || budgetMoney, maxSpins, lineChoices[0] || 3);

    const naiveWallMs = totalSpins * estimateSpinWallMs(false, gameSpeed);
    const quickStopWallMs = totalSpins * estimateSpinWallMs(true, gameSpeed);
    const runtimeRatio = naiveWallMs > 0 ? +(quickStopWallMs / naiveWallMs).toFixed(4) : 0.21;

    return {
      budgetMoney,
      rawMoney,
      budgetPct,
      picks,
      totalSpins,
      totalCost,
      totalCoins,
      totalSevens,
      totalBars,
      coinsPer1kMoney: totalCost > 0 ? +((totalCoins * 1000) / totalCost).toFixed(3) : 0,
      naiveBaseline,
      evGainPct: naiveBaseline.coinsPer1kMoney > 0
        ? +((((totalCoins * 1000) / Math.max(1, totalCost)) / naiveBaseline.coinsPer1kMoney - 1) * 100).toFixed(2)
        : 0,
      timing: {
        naiveWallMs,
        quickStopWallMs,
        runtimeRatio,
        speedupPct: +((1 - runtimeRatio) * 100).toFixed(1)
      }
    };
  }

  function computeNaiveFlatBaseline(rollFn, sqState, targetBudget, maxSpins, lines = 3) {
    // Naive policy: single fixed multiplier (e.g. 50x3 or largest bucket fitting at least 10 spins)
    let chosenBet = 1;
    for (const b of CS_BETS) {
      if (spinCostMoney(b, lines) * 5 <= targetBudget) chosenBet = b;
    }
    const bucket = `${chosenBet}x${lines}`;
    const startWt = Math.max(0, Math.floor(+sqState[bucket] || 0));
    const unitCost = spinCostMoney(chosenBet, lines);
    const steps = Math.min(maxSpins, Math.max(0, Math.floor(targetBudget / Math.max(1, unitCost))));
    let coins = 0;
    for (let i = 0; i < steps; i++) {
      coins += evaluateSlotSpin(rollFn, chosenBet, lines, startWt + i).coinsWon;
    }
    const cost = steps * unitCost;
    return {
      bucket,
      bet: chosenBet,
      lines,
      steps,
      costMoney: cost,
      coinsOut: coins,
      coinsPer1kMoney: cost > 0 ? +((coins * 1000) / cost).toFixed(3) : 0
    };
  }

  /**
   * Computes exact per-spin wall-clock ms for Naive waiting vs Quick-Stop (`ds?.()`) turbo tap.
   * Naive: 140ms startup + (650 + 330 + 1700 = 2680ms) / speed = ~2820ms at 1x.
   * Quick-Stop: 145ms after start (all 3 reels launched) + 3 quick-stop clicks cancelling timers + 180ms settle = ~595ms (~21.1% of naive!).
   */
  function estimateSpinWallMs(useQuickStop, gameSpeed = 1) {
    const sp = Math.max(1, +gameSpeed || 1);
    if (!useQuickStop) {
      const waitSum = NAIVE_REEL_WAIT_MS[0] + NAIVE_REEL_WAIT_MS[1] + NAIVE_REEL_WAIT_MS[2];
      return Math.round((140 + waitSum) / sp + 40);
    }
    const tapSum = QUICK_STOP_TAP_MS[0] + QUICK_STOP_TAP_MS[1] + QUICK_STOP_TAP_MS[2];
    return Math.round(tapSum / sp + 300 / Math.sqrt(sp));
  }

  function shopStonesForProgress(unlocked = 100) {
    const u = Number.isFinite(+unlocked) ? +unlocked : 100;
    const out = ['fire-stone', 'water-stone', 'thunder-stone', 'leaf-stone', 'moon-stone'];
    if (u >= 14) out.push('sun-stone');
    if (u >= 48) out.push('shiny-stone', 'dusk-stone', 'dawn-stone', 'ice-stone');
    return out;
  }

  function predictNextMysteryPrizes(snap, count = 5) {
    const seed = snap?.seed || { since: '', id: '' };
    const roll = RNG.mkRoll(RNG.CS_HASH_KEY, seed.since, seed.id);
    const startSeq = Math.max(0, Math.floor(+(snap?.casino?.mys || 0)));
    const stones = shopStonesForProgress(snap?.story?.unlocked);
    const badges = (snap?.story?.badges || []).length || 8;
    const order = ['exp-candy-s', 'exp-candy-m', 'exp-candy-xl', 'exp-candy-big'];
    const req = [0, 3, 6, 8];

    const out = [];
    for (let i = 0; i < count; i++) {
      const seq = startSeq + i;
      let x = roll('mys', seq, 0) * 100;
      let raw = 'exp-candy-s';
      for (const [k, w] of CS_MYS_TABLE) {
        if ((x -= w) < 0) { raw = k; break; }
      }
      let item = raw;
      if (raw === 'stone') {
        item = stones[Math.floor(roll('mys', seq, 1) * stones.length)] || 'fire-stone';
      } else {
        let idx = order.indexOf(raw);
        while (idx > 0 && badges < req[idx]) idx--;
        if (idx >= 0) item = order[idx];
      }
      out.push({ seq, item, name: CS_ITEM_ZH[item] || item });
    }
    return out;
  }

  function predictNextPushSkyDrops(snap, count = 5) {
    const seed = snap?.seed || { since: '', id: '' };
    const roll = RNG.mkRoll(RNG.CS_HASH_KEY, seed.since, seed.id);
    const startK = Math.max(0, Math.floor(+(snap?.casino?.push?.k || 0)));
    const stones = shopStonesForProgress(snap?.story?.unlocked);
    const out = [];

    for (let i = 0; i < count; i++) {
      const k = startK + i;
      const r0 = roll('pushsky', k, 0);
      if (r0 < 0.55) {
        let r1 = roll('pushsky', k, 1);
        let tier = 0;
        for (; tier < CS_GEM_TIERS.length - 1 && (r1 -= CS_GEM_TIERS[tier]) >= 0;) tier++;
        const type = CS_GEM_TYPES[Math.floor(roll('pushsky', k, 2) * CS_GEM_TYPES.length)];
        out.push({ k, kind: 'gem', tier, type, name: `${CS_TIER_ZH[tier]}${CS_TYPE_ZH[type]}宝石` });
      } else if (r0 < 0.85 && stones.length) {
        const item = stones[Math.floor(roll('pushsky', k, 3) * stones.length)];
        out.push({ k, kind: 'stone', tier: 1, item, name: CS_ITEM_ZH[item] || item });
      } else {
        const item = CS_EVO_ITEMS[Math.floor(roll('pushsky', k, 3) * CS_EVO_ITEMS.length)];
        out.push({ k, kind: 'evo', tier: 1, item, name: CS_ITEM_ZH[item] || item });
      }
    }
    return out;
  }

  return Object.freeze({
    CS_REELS,
    CS_LINES,
    CS_PAY,
    CS_BETS,
    CS_LINE_OPTIONS,
    CS_ITEM_ZH,
    spinCostMoney,
    evaluateSlotSpin,
    planOptimalCrossBucketSpins,
    computeNaiveFlatBaseline,
    estimateSpinWallMs,
    predictNextMysteryPrizes,
    predictNextPushSkyDrops
  });
});

;
/* --- MODULE: core/remote-config.js --- */
/**
 * Poke'Catch Planner v4.0.0 — MV3-Safe Lightweight Remote JSON Data/Config/Theme Hot-Update (`remote-config.js`)
 * Strictly fetches JSON data/theme overrides ONLY (`live.json` / `remote-config.json`),
 * validates plain-data schema, caches with TTL, and falls back cleanly to local bundled data.
 *
 * SECURITY & MV3 COMPLIANCE:
 *   - NEVER fetches, evaluates, or injects remote JavaScript (`eval`, `Function`, `<script>`).
 *   - Short timeout (3500ms) so offline or slow networks never stall UI or solvers.
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_REMOTE_CONFIG = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';

  const DEFAULT_REMOTE_URL = 'https://raw.githubusercontent.com/goupenguin/pokecatch-planner/main/src/data/live.json';
  const LS_CACHE_KEY = 'pcp_v4_remote_json_cache';
  const TTL_MS = 6 * 3600 * 1000; // 6 hours
  const TIMEOUT_MS = 3500;

  const ALLOWED_THEME_TOKENS = new Set([
    '--pcp-bg-base',
    '--pcp-bg-card',
    '--pcp-bg-elev',
    '--pcp-accent-emerald',
    '--pcp-accent-amber',
    '--pcp-accent-blue'
  ]);

  let currentStatus = {
    enabled: true,
    source: 'local_fallback',
    checkedAt: null,
    remoteVersion: null,
    overridesApplied: 0,
    error: null
  };

  function sanitizeRemoteJson(rawObj) {
    if (!rawObj || typeof rawObj !== 'object' || Array.isArray(rawObj)) {
      throw new Error('Remote config must be a JSON object');
    }
    // Reject any object carrying executable/script fields
    for (const forbidden of ['script', 'js', 'code', 'eval', 'html']) {
      if (forbidden in rawObj) {
        throw new Error(`Forbidden executable key in remote JSON: ${forbidden}`);
      }
    }

    const clean = {
      src: typeof rawObj.src === 'string' ? rawObj.src.slice(0, 120) : null,
      version: typeof rawObj.version === 'string' ? rawObj.version.slice(0, 32) : null,
      raids: Array.isArray(rawObj.raids)
        ? rawObj.raids
            .filter(r => r && Number.isInteger(+r.mega) && Number.isFinite(+r.power) && Number.isFinite(+r.hp))
            .map(r => ({
              key: String(r.key || '').slice(0, 40),
              mega: +r.mega,
              reg: String(r.reg || 'kanto').slice(0, 20),
              power: +r.power,
              hp: +r.hp,
              when: r.when ? String(r.when).slice(0, 20) : null
            }))
        : null,
      megaNext: rawObj.megaNext && typeof rawObj.megaNext === 'object'
        ? {
            week: String(rawObj.megaNext.week || '').slice(0, 16),
            foe: +rawObj.megaNext.foe || 0,
            zh: String(rawObj.megaNext.zh || '').slice(0, 40)
          }
        : null,
      themeTokens: {}
    };

    if (rawObj.themeTokens && typeof rawObj.themeTokens === 'object') {
      for (const [k, v] of Object.entries(rawObj.themeTokens)) {
        if (ALLOWED_THEME_TOKENS.has(k) && typeof v === 'string' && /^#[0-9a-fA-F]{3,8}$|^rgba?\([0-9.,\s%]+\)$/.test(v.trim())) {
          clean.themeTokens[k] = v.trim();
        }
      }
    }

    return clean;
  }

  function readCached() {
    try {
      const raw = root.localStorage?.getItem(LS_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.data || !parsed.fetchedAt) return null;
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function writeCached(data) {
    try {
      root.localStorage?.setItem(LS_CACHE_KEY, JSON.stringify({
        fetchedAt: Date.now(),
        data
      }));
    } catch (_) {}
  }

  async function refreshRemoteConfig(opts = {}) {
    const enabled = opts.enabled !== false;
    if (!enabled) {
      currentStatus = { ...currentStatus, enabled: false, source: 'disabled' };
      return { ok: true, status: currentStatus, data: null };
    }

    const cached = !opts.force ? readCached() : null;
    if (cached && Date.now() - cached.fetchedAt < (opts.ttlMs ?? TTL_MS)) {
      currentStatus = {
        enabled: true,
        source: 'cache',
        checkedAt: cached.fetchedAt,
        remoteVersion: cached.data.version || cached.data.src || 'cached',
        overridesApplied: (cached.data.raids?.length || 0) + Object.keys(cached.data.themeTokens || {}).length,
        error: null
      };
      return { ok: true, status: currentStatus, data: cached.data };
    }

    const fetchFn = opts.fetchFn || (typeof fetch === 'function' ? fetch : null);
    if (!fetchFn) {
      currentStatus = { ...currentStatus, source: 'local_fallback', checkedAt: Date.now(), error: 'fetch_unavailable' };
      return { ok: false, status: currentStatus, data: cached?.data || null };
    }

    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), opts.timeoutMs ?? TIMEOUT_MS) : null;

    try {
      const res = await fetchFn(opts.url || DEFAULT_REMOTE_URL, {
        method: 'GET',
        cache: 'no-store',
        ...(ctrl ? { signal: ctrl.signal } : {})
      });
      if (!res || !res.ok) {
        throw new Error(`HTTP ${res?.status || 0}`);
      }
      const json = await res.json();
      const clean = sanitizeRemoteJson(json);
      writeCached(clean);
      currentStatus = {
        enabled: true,
        source: 'remote_json',
        checkedAt: Date.now(),
        remoteVersion: clean.version || clean.src || 'live',
        overridesApplied: (clean.raids?.length || 0) + Object.keys(clean.themeTokens || {}).length,
        error: null
      };
      return { ok: true, status: currentStatus, data: clean };
    } catch (err) {
      currentStatus = {
        enabled: true,
        source: 'local_fallback',
        checkedAt: Date.now(),
        remoteVersion: cached?.data?.version || null,
        overridesApplied: 0,
        error: String(err?.message || err)
      };
      return { ok: false, status: currentStatus, data: cached?.data || null };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function applyThemeTokensToDocument(doc, cleanConfig) {
    if (!doc?.documentElement || !cleanConfig?.themeTokens) return 0;
    let count = 0;
    for (const [k, v] of Object.entries(cleanConfig.themeTokens)) {
      if (ALLOWED_THEME_TOKENS.has(k)) {
        doc.documentElement.style.setProperty(k, v);
        count++;
      }
    }
    return count;
  }

  function getStatus() {
    return { ...currentStatus };
  }

  return Object.freeze({
    DEFAULT_REMOTE_URL,
    ALLOWED_THEME_TOKENS,
    sanitizeRemoteJson,
    refreshRemoteConfig,
    applyThemeTokensToDocument,
    getStatus
  });
});

;
/* --- MODULE: core/idle-scheduler.js --- */
/**
 * Poke'Catch Planner v4.0.0 — Two-Tier Idle Background Precomputation Scheduler (`idle-scheduler.js`)
 * Implements Section 18 (`t1425u`):
 *   1. Immediate yield on ANY pointer / touch / key / wheel user activity so foreground gameplay stays 60fps.
 *   2. Tier 1 Brief Idle (15–30s untouched): warms up immediate Morning Overview & Cultivation Guide if cache is cold.
 *   3. Tier 2 Deep AFK Idle (15–30min untouched): runs deep background jobs one-by-one (Pokéblock widened seeded
 *      search, Candy Factory ROI, Underground optimality, Battle Tower 4-week themes, Boss Raid marginal ROI),
 *      automatically pausing if `navigator.getBattery()` reports low battery (`level < 0.25`) while discharging!
 *   4. Persists precomputed bundle in `localStorage` + `PCP_RESULT_CACHE` (`IndexedDB`) keyed by
 *      `(day, rosterHash, friendLendHash)` for **0ms instant open** on return!
 */
(function (root, factory) {
  const rng = (typeof module === 'object' && module.exports) ? require('./rng.js') : root.PCP_RNG;
  const cache = (typeof module === 'object' && module.exports) ? require('./result-cache.js') : root.PCP_RESULT_CACHE;
  const actions = (typeof module === 'object' && module.exports) ? require('../bridge/actions.js') : root.PCP_ACTIONS;
  const api = factory(rng, cache, actions, root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_IDLE_SCHEDULER = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (RNG, CACHE, ACTIONS, root) {
  'use strict';

  const LS_PRECOMPUTE_PREFIX = 'pcp_v4_precomp:';
  const BRIEF_IDLE_MS = 18_000;        // 18s untouched -> light warm-up
  const DEEP_IDLE_MS = 15 * 60_000;    // 15min untouched -> deep AFK precompute
  const LOW_BATTERY_THRESHOLD = 0.25;

  function buildPrecomputeCompositeKey(snap) {
    if (!snap) return null;
    const day = snap.today || RNG.parisDate();
    const rosterHash = CACHE.combatRosterHash(snap.mons, m => !m.link89);
    const friendLendHash = CACHE.borrowedPoolHash(snap);
    return `${day}|${rosterHash}|${friendLendHash}`;
  }

  const LS_TOWER_PREFIX = 'pcp_v4_tower:';
  const TOWER_KEEP_WEEKS = 3;

  // Exact Battle Tower plan persisted per tower week + roster hash + friend-lend hash,
  // so a new day inside the same week still opens with the exact plan.
  function towerWeekKeyOf(snap) {
    if (!snap) return null;
    let week = null;
    try { week = RNG.towerWeekKey(); } catch (_) {}
    if (!week) week = snap.tower?.bestWeek || snap.today || 'week';
    const rosterHash = CACHE.combatRosterHash(snap.mons, m => !m.link89);
    const friendLendHash = CACHE.borrowedPoolHash(snap);
    return week + '|' + rosterHash + '|' + friendLendHash;
  }

  function readTowerWeekPlan(snap) {
    const k = towerWeekKeyOf(snap);
    if (!k) return null;
    const mem = CACHE.getSync('v4.0.0|towerweek|' + k);
    if (mem && mem.baseline) return mem;
    try {
      const raw = root.localStorage?.getItem(LS_TOWER_PREFIX + k);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.baseline) {
          CACHE.setSync('v4.0.0|towerweek|' + k, parsed);
          return parsed;
        }
      }
    } catch (_) {}
    return null;
  }

  function persistTowerWeekPlan(snap, plan) {
    const k = towerWeekKeyOf(snap);
    if (!k || !plan || !plan.baseline) return false;
    CACHE.setSync('v4.0.0|towerweek|' + k, plan);
    try {
      if (root.localStorage) {
        const week = k.split('|')[0];
        const mine = [];
        for (let i = 0; i < root.localStorage.length; i++) {
          const key = root.localStorage.key(i);
          if (key && key.startsWith(LS_TOWER_PREFIX)) mine.push(key);
        }
        const others = mine.filter(key => key !== LS_TOWER_PREFIX + k && !key.startsWith(LS_TOWER_PREFIX + week + '|'));
        others.sort();
        while (others.length >= TOWER_KEEP_WEEKS) root.localStorage.removeItem(others.shift());
        for (const key of mine) if (key.startsWith(LS_TOWER_PREFIX + week + '|') && key !== LS_TOWER_PREFIX + k) root.localStorage.removeItem(key);
        const text = JSON.stringify(plan);
        if (text.length < 350000) root.localStorage.setItem(LS_TOWER_PREFIX + k, text);
      }
    } catch (_) {}
    return true;
  }

  // Merge a locally persisted exact tower plan into a cultivation guide without touching the worker.
  function hydrateGuideWithTower(guide, snap) {
    if (!guide || !Array.isArray(guide.pillars)) return guide;
    const tp = guide.pillars.find(p => p && p.key === 'tower');
    if (tp && tp.exact) return guide;
    const plan = readTowerWeekPlan(snap);
    if (!plan) return guide;
    const theme = String(tp?.subtitle || '').split(' · ')[0];
    const base = plan.baseline.medianFloor;
    const pillars = guide.pillars.map((p) => {
      if (!p || p.key !== 'tower') return p;
      const rows = (plan.singleMonRankings || []).slice(0, 4).map(r => ({
        uid: r.uid, id: r.id, name: r.name || (root.PCP_MON_ICON?.nameOf ? root.PCP_MON_ICON.nameOf(r.id) : String(r.id)), shiny: !!r.shiny,
        level: r.fromLevel, toLevel: r.toLevel, rank: r.rank,
        bottleneck: '缺经验', actionType: 'level_up', actionLabel: '升至 Lv.' + r.toLevel,
        costText: '', xlEquivalentCost: r.cost ? r.cost.xlEquivalent : 0, candyDose: r.cost ? r.cost.dose : null,
        gemsNeeded: 0, tasteBlocksNeeded: 0,
        marginalFloorGain: r.floorGain, marginalGain: r.floorGain,
        concreteRewardText: '冲破第 ' + plan.targetFloor + ' 层奖励档（+' + r.floorGain + '层）',
        roiScore: +((r.floorGain || 0) / Math.max(0.05, r.cost ? r.cost.xlEquivalent : 1)).toFixed(4),
        pillarLabel: '对战塔', crossModes: ['对战塔'], crossModeBadge: null
      }));
      return { ...p, exact: true, subtitle: theme + ' · 精确模拟 ' + base + ' 层 · 最少糖冲第 ' + plan.targetFloor + ' 层', baselineFloor: base, targetFloor: plan.targetFloor, lowestCandyPlan: plan.plan || null, rows: rows.length ? rows : p.rows };
    });
    return { ...guide, pillars, towerExact: true };
  }

  function readInstantBundle(snap) {
    const compKey = buildPrecomputeCompositeKey(snap);
    if (!compKey) return null;
    const memHit = CACHE.getSync(`v4.0.0|bundle|${compKey}`);
    if (memHit) return { key: compKey, source: 'memory', bundle: memHit };
    try {
      const raw = root.localStorage?.getItem(LS_PRECOMPUTE_PREFIX + compKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        CACHE.setSync(`v4.0.0|bundle|${compKey}`, parsed);
        return { key: compKey, source: 'localStorage', bundle: parsed };
      }
    } catch (_) {}
    return null;
  }

  async function persistInstantBundle(compKey, partial) {
    if (!compKey || !partial) return null;
    const cacheKey = `v4.0.0|bundle|${compKey}`;
    const existing = (await CACHE.get(cacheKey)) || {};
    const merged = { ...existing, ...partial, compositeKey: compKey, updatedAt: Date.now() };
    await CACHE.set(cacheKey, merged);
    try {
      if (root.localStorage) {
        // Prune stale precompute keys first so localStorage never bloats
        for (let i = root.localStorage.length - 1; i >= 0; i--) {
          const k = root.localStorage.key(i);
          if (k && k.startsWith(LS_PRECOMPUTE_PREFIX) && k !== LS_PRECOMPUTE_PREFIX + compKey) {
            root.localStorage.removeItem(k);
          }
        }
        const serialized = JSON.stringify(merged);
        if (serialized.length < 350_000) {
          root.localStorage.setItem(LS_PRECOMPUTE_PREFIX + compKey, serialized);
        }
      }
    } catch (_) {}
    return merged;
  }

  async function isBatterySafeToDeepCompute(nav = root.navigator) {
    if (!nav || typeof nav.getBattery !== 'function') return true;
    try {
      const bat = await nav.getBattery();
      if (!bat) return true;
      if (bat.charging === false && Number.isFinite(bat.level) && bat.level < LOW_BATTERY_THRESHOLD) {
        return false;
      }
      return true;
    } catch (_) {
      return true;
    }
  }

  function createIdleScheduler(options = {}) {
    const getSnapshot = options.getSnapshot || (() => root.PCP_V4?.getSnapshot?.() || null);
    const dispatchCompute = options.dispatchCompute || ((action, payload) => root.PCP_V4?.requestCompute?.(action, payload));
    const briefIdleMs = options.briefIdleMs ?? BRIEF_IDLE_MS;
    const deepIdleMs = options.deepIdleMs ?? DEEP_IDLE_MS;

    let lastActivityAt = Date.now();
    let activeEpoch = 0;
    let runningTier = null;
    let briefTimer = null;
    let deepTimer = null;
    let idleHandle = null;
    let destroyed = false;
    let completedBriefKey = null;
    let completedDeepKey = null;
    let yieldCount = 0;

    function cancelIdleSlice() {
      if (idleHandle != null) {
        if (typeof root.cancelIdleCallback === 'function') root.cancelIdleCallback(idleHandle);
        else clearTimeout(idleHandle);
        idleHandle = null;
      }
    }

    function scheduleIdleSlice(fn) {
      if (typeof root.requestIdleCallback === 'function') {
        idleHandle = root.requestIdleCallback(fn, { timeout: 1500 });
      } else {
        idleHandle = setTimeout(() => fn({ timeRemaining: () => 12, didTimeout: false }), 40);
      }
    }

    function armTimers() {
      if (destroyed) return;
      if (briefTimer) clearTimeout(briefTimer);
      if (deepTimer) clearTimeout(deepTimer);
      briefTimer = setTimeout(() => triggerTier('brief'), briefIdleMs);
      deepTimer = setTimeout(() => triggerTier('deep'), deepIdleMs);
    }

    /**
     * Immediately yields / aborts in-flight background precompute queue on user input!
     */
    function notifyUserActivity() {
      lastActivityAt = Date.now();
      if (runningTier) {
        activeEpoch++;
        runningTier = null;
        yieldCount++;
        cancelIdleSlice();
      }
      armTimers();
    }

    function buildJobsForTier(tier, snap) {
      const A = ACTIONS.ACTIONS;
      if (tier === 'brief') {
        return [
          { field: 'cultivationGuide', action: A.COMPUTE_CULTIVATION_GUIDE, payload: { snap, mode: 'light' } },
          { field: 'smartCandy', action: A.COMPUTE_SMART_CANDY, payload: { snap } },
          { field: 'forecast', action: A.COMPUTE_FORECAST, payload: { snap } },
          { field: 'towerCandy', action: A.COMPUTE_TOWER_CANDY, payload: { snap, samples: 1, maxCandidates: 5, maxComboSize: 2 } }
        ].filter(j => !!j.action);
      }
      // Deep AFK tier: one job at a time across all heavy solvers
      return [
        { field: 'cultivationGuide', action: A.COMPUTE_CULTIVATION_GUIDE, payload: { snap, mode: 'deep' } },
        { field: 'pokeblockToday', action: A.COMPUTE_BLOC_TODAY, payload: { snap, cand: 28, permuteOrder: true } },
        { field: 'candyLight', action: A.COMPUTE_CANDY_LIGHT, payload: { snap, includeAverageSplit: true } },
        { field: 'underground', action: A.COMPUTE_UG_SOLVE, payload: { snap } },
        { field: 'dailyRaid', action: A.COMPUTE_RAID_DAILY, payload: { snap } },
        { field: 'towerCandy', action: A.COMPUTE_TOWER_CANDY, payload: { snap, samples: 5 } },
        { field: 'bossRoi', action: A.COMPUTE_BOSS_ROI, payload: { snap } },
        { field: 'forecast', action: A.COMPUTE_FORECAST, payload: { snap } }
      ].filter(j => !!j.action);
    }

    async function triggerTier(tier) {
      if (destroyed || runningTier) return false;
      const snap = getSnapshot();
      if (!snap) return false;

      const compKey = buildPrecomputeCompositeKey(snap);
      if (!compKey) return false;
      if (tier === 'brief' && (completedBriefKey === compKey || completedDeepKey === compKey)) return false;
      if (tier === 'deep' && completedDeepKey === compKey) return false;

      if (tier === 'deep') {
        const batteryOk = await isBatterySafeToDeepCompute(options.navigator || root.navigator);
        if (!batteryOk) return false;
      }

      // Skip already-cached instant bundle in brief mode
      if (tier === 'brief' && readInstantBundle(snap)?.bundle?.cultivationGuide && (readInstantBundle(snap)?.bundle?.towerCandy || readTowerWeekPlan(snap))) {
        completedBriefKey = compKey;
        return true;
      }

      const myEpoch = ++activeEpoch;
      runningTier = tier;
      const jobs = buildJobsForTier(tier, snap);

      for (const job of jobs) {
        if (destroyed || myEpoch !== activeEpoch) return false;
        await new Promise((resolve) => {
          scheduleIdleSlice(() => resolve());
        });
        if (destroyed || myEpoch !== activeEpoch) return false;

        try {
          const resp = await dispatchCompute(job.action, job.payload);
          if (myEpoch !== activeEpoch) return false;
          if (resp && resp.ok && resp.result !== undefined) {
            await persistInstantBundle(compKey, { [job.field]: resp.result });
            if (job.field === 'towerCandy' && resp.result && resp.result.baseline) {
              persistTowerWeekPlan(snap, resp.result);
              try {
                const g = await dispatchCompute(A.COMPUTE_CULTIVATION_GUIDE, { snap, mode: 'light' });
                if (g && g.ok && g.result) await persistInstantBundle(compKey, { cultivationGuide: hydrateGuideWithTower(g.result, snap) });
              } catch (_) {}
              try { root.dispatchEvent?.(new CustomEvent('pcp-tower-exact', { detail: { plan: resp.result } })); } catch (_) {}
            }
          }
        } catch (_) {
          // Non-fatal in background precompute
        }
      }

      if (myEpoch === activeEpoch) {
        if (tier === 'brief') completedBriefKey = compKey;
        if (tier === 'deep') {
          completedBriefKey = compKey;
          completedDeepKey = compKey;
        }
        runningTier = null;
      }
      return true;
    }

    const events = ['pointerdown', 'touchstart', 'keydown', 'wheel'];
    if (options.attachListeners !== false && typeof root.addEventListener === 'function') {
      for (const ev of events) {
        root.addEventListener(ev, notifyUserActivity, { passive: true, capture: true });
      }
      armTimers();
    }

    function destroy() {
      destroyed = true;
      activeEpoch++;
      runningTier = null;
      cancelIdleSlice();
      if (briefTimer) clearTimeout(briefTimer);
      if (deepTimer) clearTimeout(deepTimer);
      if (options.attachListeners !== false && typeof root.removeEventListener === 'function') {
        for (const ev of events) {
          root.removeEventListener(ev, notifyUserActivity, { capture: true });
        }
      }
    }

    return {
      notifyUserActivity,
      triggerTier,
      readInstantBundle: () => readInstantBundle(getSnapshot()),
      status: () => ({
        runningTier,
        lastActivityAt,
        completedBriefKey,
        completedDeepKey,
        yieldCount
      }),
      destroy
    };
  }

  return Object.freeze({
    BRIEF_IDLE_MS,
    DEEP_IDLE_MS,
    LOW_BATTERY_THRESHOLD,
    buildPrecomputeCompositeKey,
    readInstantBundle,
    persistInstantBundle,
    towerWeekKeyOf,
    readTowerWeekPlan,
    persistTowerWeekPlan,
    hydrateGuideWithTower,
    isBatterySafeToDeepCompute,
    createIdleScheduler
  });
});

;
/* --- MODULE: storage/local-vault.js --- */
/**
 * Poke'Catch Planner v4.0.0 — Strictly Local 3-Snapshot Auto-Backup Vault (`local-vault.js`)
 * Silently maintains the last 3 distinct local save snapshots per trainer profile in
 * `IndexedDB` (with `localStorage` metadata index fallback).
 *
 * STRICT SAFETY INVARIANTS:
 *   - 100% READ-ONLY with respect to game state: NEVER writes to `gachamon-save-v1`.
 *   - 100% LOCAL: ZERO network calls, ZERO cloud uploads.
 *   - Provides 1-click JSON copy / download / verified preview for user-initiated recovery.
 */
(function (root, factory) {
  const rng = (typeof module === 'object' && module.exports) ? require('../core/rng.js') : root.PCP_RNG;
  const api = factory(rng, root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_LOCAL_VAULT = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (RNG, root) {
  'use strict';

  const MAX_SNAPSHOTS = 3;
  const MIN_INTERVAL_MS = 10 * 60 * 1000; // Auto-snapshot every >= 10 min on meaningful progress
  const IDB_NAME = 'pcp_local_vault_v4';
  const IDB_STORE = 'snapshots';
  const LS_INDEX_KEY = 'pcp_v4_vault_index';
  const LS_FALLBACK_PREFIX = 'pcp_v4_vault_slot_';

  const memoryStore = new Map();
  let dbPromise = null;

  function openVaultDb() {
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE, { keyPath: 'profileId' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
    return dbPromise;
  }

  async function sha256Hex(raw) {
    if (root?.crypto?.subtle && typeof TextEncoder !== 'undefined') {
      try {
        const buf = await root.crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
        return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
      } catch (_) {}
    }
    return `${RNG.hash64(raw)}_${raw.length.toString(16)}`;
  }

  function inspectRawSave(raw) {
    if (typeof raw !== 'string' || raw.length < 16 || raw.length > 20_000_000) {
      throw new Error('Invalid raw save size');
    }
    const parsed = JSON.parse(raw);
    const trainer = parsed?.trainer || {};
    const mons = parsed?.fmt === 2 ? parsed?.mz?.m : parsed?.mons;
    if (!Array.isArray(mons)) {
      throw new Error('Save missing Pokémon array');
    }
    const profileId = RNG.hash64(`${trainer.since ?? ''}:${trainer.id ?? trainer.name ?? 'local'}`);
    let shinyCount = 0;
    if (parsed?.dex && typeof parsed.dex === 'object') {
      for (const v of Object.values(parsed.dex)) {
        if (Array.isArray(v) ? v[3] : v?.shiny) shinyCount++;
      }
    }
    return {
      profileId,
      trainerName: String(trainer.name || '训练家').slice(0, 32),
      monCount: mons.length,
      shinyCount,
      battles: Math.max(0, Math.floor(+(parsed?.stats?.battles ?? parsed?.battles ?? 0))),
      money: Number.isFinite(+parsed?.money) ? +parsed.money : 0,
      bytes: raw.length
    };
  }

  async function readProfileRecord(profileId) {
    const db = await openVaultDb();
    if (db) {
      const rec = await new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_STORE, 'readonly');
          const req = tx.objectStore(IDB_STORE).get(profileId);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        } catch (_) {
          resolve(null);
        }
      });
      if (rec) return rec;
    }
    if (memoryStore.has(profileId)) return memoryStore.get(profileId);
    try {
      const fallback = root.localStorage?.getItem(LS_FALLBACK_PREFIX + profileId);
      if (fallback) return JSON.parse(fallback);
    } catch (_) {}
    return null;
  }

  async function writeProfileRecord(record) {
    memoryStore.set(record.profileId, record);
    const db = await openVaultDb();
    let persistedIdb = false;
    if (db) {
      persistedIdb = await new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_STORE, 'readwrite');
          tx.objectStore(IDB_STORE).put(record);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch (_) {
          resolve(false);
        }
      });
    }
    // Lightweight index in localStorage so Settings renders snapshot timestamps immediately
    try {
      if (root.localStorage) {
        const metaIndex = {
          profileId: record.profileId,
          trainerName: record.trainerName,
          updatedAt: record.updatedAt,
          snapshots: record.snapshots.map(({ raw: _omit, ...meta }) => meta)
        };
        root.localStorage.setItem(LS_INDEX_KEY, JSON.stringify(metaIndex));
        if (!persistedIdb && JSON.stringify(record).length < 1_800_000) {
          root.localStorage.setItem(LS_FALLBACK_PREFIX + record.profileId, JSON.stringify(record));
        }
      }
    } catch (_) {}
    return record;
  }

  /**
   * Captures a new local snapshot if `force === true` or >= `MIN_INTERVAL_MS` elapsed with changed digest.
   * Keeps strictly the 3 newest distinct snapshots (`slot 1..3`).
   */
  async function maybeCaptureSnapshot(rawSave, opts = {}) {
    const info = inspectRawSave(rawSave);
    const digest = await sha256Hex(rawSave);
    const now = opts.now || Date.now();
    const existing = (await readProfileRecord(info.profileId)) || {
      profileId: info.profileId,
      trainerName: info.trainerName,
      updatedAt: 0,
      snapshots: []
    };

    const newest = existing.snapshots[0] || null;
    if (newest && newest.digest === digest) {
      return { captured: false, reason: 'identical_digest', profileId: info.profileId, snapshots: listMeta(existing) };
    }
    if (!opts.force && newest && now - newest.capturedAt < (opts.minIntervalMs ?? MIN_INTERVAL_MS)) {
      return { captured: false, reason: 'throttled', profileId: info.profileId, snapshots: listMeta(existing) };
    }

    const entry = {
      id: `snap_${now.toString(36)}_${digest.slice(0, 8)}`,
      capturedAt: now,
      digest,
      trainerName: info.trainerName,
      monCount: info.monCount,
      shinyCount: info.shinyCount,
      battles: info.battles,
      money: info.money,
      bytes: info.bytes,
      raw: rawSave
    };

    const filtered = existing.snapshots.filter(s => s && s.digest !== digest);
    const nextSnapshots = [entry, ...filtered].slice(0, MAX_SNAPSHOTS).map((s, idx) => ({
      ...s,
      slot: idx + 1
    }));

    const updated = {
      profileId: info.profileId,
      trainerName: info.trainerName,
      updatedAt: now,
      snapshots: nextSnapshots
    };

    await writeProfileRecord(updated);
    return { captured: true, reason: 'saved', profileId: info.profileId, snapshots: listMeta(updated) };
  }

  function listMeta(record) {
    if (!record || !Array.isArray(record.snapshots)) return [];
    return record.snapshots.map(({ raw: _raw, ...meta }) => meta);
  }

  async function listSnapshots(profileId = null) {
    let pid = profileId;
    if (!pid) {
      try {
        const idx = JSON.parse(root.localStorage?.getItem(LS_INDEX_KEY) || 'null');
        pid = idx?.profileId || null;
      } catch (_) {}
    }
    if (!pid && memoryStore.size > 0) {
      pid = [...memoryStore.keys()][0];
    }
    if (!pid) return [];
    const rec = await readProfileRecord(pid);
    return listMeta(rec);
  }

  /**
   * Verifies integrity (`sha256Hex(raw) === snapshot.digest`) and returns raw JSON for user clipboard/download restore.
   * NEVER writes directly into `gachamon-save-v1`.
   */
  async function exportVerifiedSnapshot(profileId, slotOrId = 1) {
    let pid = profileId;
    if (!pid && memoryStore.size > 0) pid = [...memoryStore.keys()][0];
    if (!pid) {
      try {
        pid = JSON.parse(root.localStorage?.getItem(LS_INDEX_KEY) || 'null')?.profileId || null;
      } catch (_) {}
    }
    if (!pid) throw new Error('未找到本地备份档案');
    const rec = await readProfileRecord(pid);
    if (!rec?.snapshots?.length) throw new Error('当前尚无本地快照');
    const snap = rec.snapshots.find(s => s.slot === +slotOrId || s.id === slotOrId) || rec.snapshots[0];
    const actualDigest = await sha256Hex(snap.raw);
    if (actualDigest !== snap.digest) {
      throw new Error('本地快照哈希校验不匹配，已拒绝导出');
    }
    inspectRawSave(snap.raw);
    return {
      verified: true,
      slot: snap.slot,
      id: snap.id,
      capturedAt: snap.capturedAt,
      digest: snap.digest,
      trainerName: snap.trainerName,
      monCount: snap.monCount,
      shinyCount: snap.shinyCount,
      bytes: snap.bytes,
      raw: snap.raw
    };
  }

  return Object.freeze({
    MAX_SNAPSHOTS,
    MIN_INTERVAL_MS,
    inspectRawSave,
    maybeCaptureSnapshot,
    listSnapshots,
    exportVerifiedSnapshot
  });
});

;
/* --- MODULE: ui/mon-icon.js --- */
/**
 * Poke'Catch Planner v4.0.0 — Global Native Pokémon Sprite Icon Helper (`mon-icon.js`)
 * Renders crisp native game Pokémon sprites (`assets/pokemon/[shiny/]<id>.png`) everywhere
 * Pokémon appear across native cards, HUD popovers, and Hi-Tech panel views.
 *
 * GUARANTEES:
 *   - Fixed `width` & `height` pixel dimensions -> ZERO Cumulative Layout Shift (CLS = 0)!
 *   - `loading="lazy"`, `decoding="async"`, `image-rendering: pixelated` -> ZERO main-thread lag!
 *   - Automatic fallback from special form ID -> base species ID -> inline SVG pixel Pokéball!
 */
(function (root, factory) {
  const slim = (typeof module === 'object' && module.exports) ? require('../core/save-slim.js') : root.PCP_SAVE_SLIM;
  const api = factory(slim, root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PCP_MON_ICON = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (SLIM, root) {
  'use strict';

  const GAME_ASSET_ORIGIN = 'https://pokecatch-online.app';
  const FALLBACK_BALL_SVG =
    "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='9' fill='%23232c40' stroke='%238896b3' stroke-width='2'/%3E%3Cpath d='M3 12h18' stroke='%238896b3' stroke-width='2'/%3E%3Ccircle cx='12' cy='12' r='3' fill='%23eef2f9'/%3E%3C/svg%3E";

  let speciesNameMap = null;

  function setSpeciesMap(spMap) {
    if (spMap && typeof spMap === 'object') {
      speciesNameMap = spMap;
    }
  }

  function nameOf(id, fallback = null) {
    const n = +id || 0;
    if (speciesNameMap?.[n]?.n) return speciesNameMap[n].n;
    if (speciesNameMap?.[n] && typeof speciesNameMap[n] === 'string') return speciesNameMap[n];
    const base = SLIM?.baseOfId ? SLIM.baseOfId(n) : n;
    if (base !== n && speciesNameMap?.[base]?.n) return speciesNameMap[base].n;
    return fallback || `#${n}`;
  }

  function resolveAssetOrigin() {
    if (root?.location?.hostname === 'pokecatch-online.app') {
      return '';
    }
    return GAME_ASSET_ORIGIN;
  }

  function spriteUrl(id, shiny = false) {
    const cleanId = Math.max(1, Math.floor(+id || 1));
    const prefix = resolveAssetOrigin();
    return `${prefix}/assets/pokemon/${shiny ? 'shiny/' : ''}${cleanId}.png`;
  }

  function escapeAttr(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  /**
   * Returns deterministic zero-CLS HTML string for a Pokémon sprite icon.
   */
  function renderIconHtml(id, opts = {}) {
    const numId = Math.max(1, Math.floor(+id || 1));
    const shiny = !!(opts.shiny || opts.s);
    const size = Math.max(16, Math.min(64, Math.floor(+(opts.size || 26))));
    const baseId = SLIM?.baseOfId ? SLIM.baseOfId(numId) : numId;
    const primarySrc = spriteUrl(numId, shiny);
    const baseSrc = baseId !== numId ? spriteUrl(baseId, shiny) : FALLBACK_BALL_SVG;
    const label = escapeAttr(opts.name || nameOf(numId));

    return (
      `<span class="pcp-mon-ic${shiny ? ' is-shiny' : ''}" style="width:${size}px;height:${size}px" title="${label}">` +
      `<img src="${escapeAttr(primarySrc)}" data-fallback="${escapeAttr(baseSrc)}" data-ball="${FALLBACK_BALL_SVG}" ` +
      `width="${size}" height="${size}" loading="lazy" decoding="async" alt="${label}">` +
      (shiny ? '<span class="pcp-sh-star" aria-hidden="true">✦</span>' : '') +
      `</span>`
    );
  }

  /**
   * Returns compact icon + name + level/rank/friend chip HTML used across lineups & forecasts.
   */
  function renderMonChipHtml(mon, opts = {}) {
    if (!mon) return '';
    const id = +(mon.id ?? mon.i ?? 1);
    const shiny = !!(mon.shiny || mon.s);
    const lv = mon.level ?? mon.l;
    const rk = mon.rank ?? mon.r;
    const borrowed = !!mon.borrowed;
    const nm = escapeAttr(mon.name || nameOf(id));
    const size = opts.size || 22;

    const metaParts = [];
    if (lv != null && opts.showLevel !== false) metaParts.push(`Lv${lv}`);
    if (rk > 0 && opts.showRank !== false) metaParts.push(`${rk}阶`);
    if (borrowed && mon.friendName) {
      const bonusPct = mon.statMult > 1
        ? `×${Number(mon.statMult).toFixed(2)}`
        : mon.lootBonus > 0
        ? `+${Math.round(mon.lootBonus * 100)}%`
        : '';
      metaParts.push(`友:${escapeAttr(mon.friendName)}${bonusPct}`);
    } else if (mon.npc) {
      metaParts.push('NPC');
    }

    return (
      `<span class="pcp-mon-chip${borrowed ? ' is-friend' : ''}">` +
      renderIconHtml(id, { shiny, size, name: nm }) +
      `<span class="nm">${nm}</span>` +
      (metaParts.length ? `<span style="color:var(--pcp-text-secondary);font-size:10.5px">${metaParts.join('·')}</span>` : '') +
      `</span>`
    );
  }

  // Global capture-phase image fallback handler (CSP-compliant: zero inline `onerror=` needed!)
  if (typeof root?.document?.addEventListener === 'function' && !root.__PCP_ICON_FALLBACK_BOUND__) {
    root.__PCP_ICON_FALLBACK_BOUND__ = true;
    root.document.addEventListener('error', (ev) => {
      const img = ev?.target;
      if (!img || img.tagName !== 'IMG' || !img.closest?.('.pcp-mon-ic')) return;
      const fb = img.dataset.fallback;
      const ball = img.dataset.ball || FALLBACK_BALL_SVG;
      if (fb && img.src !== fb && img.dataset.triedFallback !== '1') {
        img.dataset.triedFallback = '1';
        img.src = fb;
      } else if (img.src !== ball) {
        img.src = ball;
      }
    }, true);
  }

  return Object.freeze({
    FALLBACK_BALL_SVG,
    setSpeciesMap,
    nameOf,
    spriteUrl,
    renderIconHtml,
    renderMonChipHtml
  });
});

;
/* --- MODULE: content/wake-lock.js --- */
/* Screen wake lock belongs to the game document, not the planner iframe.
   Event driven: no polling, and independent of panel and calculation pause state. */
(()=>{
  'use strict';
  // A newly injected copy disposes the previous copy, including a pending request.
  window.dispatchEvent(new Event('pcp-wake-replace'));
  let sentinel=null,pending=false,disposed=false,generation=0,retried=false;
  const status=document.createElement('div');
  status.setAttribute('data-pcp','wake-status');
  status.setAttribute('role','status');
  Object.assign(status.style,{position:'fixed',right:'10px',top:'calc(env(safe-area-inset-top, 0px) + 8px)',zIndex:'2147483647',padding:'3px 6px',borderRadius:'5px',background:'#372b16',color:'#fff',font:'12px sans-serif',pointerEvents:'none',display:'none'});
  document.documentElement.appendChild(status);
  function show(message){status.textContent=message;status.style.display=message?'block':'none'}
  const supported=!!(navigator.wakeLock&&typeof navigator.wakeLock.request==='function');
  function release(lock){if(lock)try{Promise.resolve(lock.release()).catch(()=>{})}catch(_){}}
  async function acquire(){
    if(disposed||document.hidden||pending||sentinel||!supported)return;
    pending=true;const rev=generation;
    try{
      const lock=await navigator.wakeLock.request('screen');
      if(disposed||document.hidden||rev!==generation){release(lock);return}
      sentinel=lock;show('');
      lock.addEventListener('release',()=>{
        if(sentinel!==lock)return;
        sentinel=null;
        if(!disposed&&!document.hidden){show('屏幕常亮已中断');if(!retried){retried=true;acquire()}}
      },{once:true});
    }catch(_){if(!disposed&&!document.hidden&&rev===generation)show('屏幕常亮不可用（浏览器拒绝）')}
    finally{pending=false;if(!disposed&&!document.hidden&&rev!==generation)acquire()}
  }
  function visibility(){
    if(document.hidden){generation++;const lock=sentinel;sentinel=null;release(lock)}
    else {retried=false;acquire()}
  }
  function dispose(){disposed=true;generation++;const lock=sentinel;sentinel=null;release(lock);status.remove();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pcp-wake-replace',dispose)}
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('pcp-wake-replace',dispose);
  if(!supported)show('屏幕常亮不可用（浏览器不支持）');else acquire();
})();

;
/* --- MODULE: content/update-recovery.js --- */
/**
 * Poke'Catch Planner v4.0.0 — Safe Content-Script Update Recovery Guard
 * Detects chrome.runtime invalidation after extension hot-reload and prompts clean refresh.
 */
(function (root) {
  "use strict";
  if (root.__PCP_UPDATE_RECOVERY_V4__) return;
  root.__PCP_UPDATE_RECOVERY_V4__ = true;
  root.PCP_IS_RUNTIME_ALIVE = function () {
    try {
      return !!(typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.id);
    } catch (_) {
      return false;
    }
  };
})(typeof globalThis !== "undefined" ? globalThis : this);

;
/* --- MODULE: content/hud.js --- */
/**
 * Poke'Catch Planner v4.0.0 — Fixed-Height Single-Line Solid `#151a24` HUD (`hud.js`)
 * Fixes:
 *   1. PR #13 1-line vs 2-line HUD height jump: strictly locked to single-line fixed height (`--pcp-hud-h`),
 *      ZERO dynamic `padding-bottom` injected onto game layout!
 *   2. P0 Firefox idle away-clock pill lockout:
 *      - NEVER sets `pointer-events: none` or `opacity: 0.28`!
 *      - Checks ONLY `.open` modals (`#modal-root.open, #evt-pick.open`, NEVER bare `.evt-pick`!).
 *      - MINI mode restores immediately on `click` / `touchend` without `setPointerCapture` `<6px` traps!
 *   3. Top-row Red / Yellow / Blue status lights, `+/-` scale, Tablet/Phone layout toggle,
 *      compact 3-line "What's New v4.0.0" indicator dot, ZERO 30–45s reset cooldown, ZERO 8h AFK loop!
 */
(function (root) {
  'use strict';

  const LS_HUD_STATE = 'pcp_v4_hud_state';
  const LS_WHATS_NEW_SEEN = 'pcp_v4_seen_whatsnew';
  const CURRENT_VERSION = '4.0.0';

  function loadState() {
    try {
      const parsed = JSON.parse(root.localStorage?.getItem(LS_HUD_STATE) || '{}') || {};
      return {
        hidden: !!parsed.hidden,
        mini: !!parsed.mini,
        scalePct: Math.max(80, Math.min(125, +(parsed.scalePct || 100))),
        layout: ['auto', 'tablet', 'phone'].includes(parsed.layout) ? parsed.layout : 'auto'
      };
    } catch (_) {
      return { hidden: false, mini: false, scalePct: 100, layout: 'auto' };
    }
  }

  function saveState(st) {
    try {
      root.localStorage?.setItem(LS_HUD_STATE, JSON.stringify(st));
    } catch (_) {}
  }

  function hasSeenWhatsNew() {
    try {
      return root.localStorage?.getItem(LS_WHATS_NEW_SEEN) === CURRENT_VERSION;
    } catch (_) {
      return false;
    }
  }

  function markWhatsNewSeen() {
    try {
      root.localStorage?.setItem(LS_WHATS_NEW_SEEN, CURRENT_VERSION);
    } catch (_) {}
  }

  function createHudController() {
    const doc = root.document;
    if (!doc) return null;

    const state = loadState();
    let rootEl = null;
    let popEl = null;
    let lastFingerprint = '';
    let latestModel = {
      level: 'blue', // 'red' | 'yellow' | 'blue'
      text: 'v4.0.0 就绪 · 点击打开培养指南',
      clockText: ''
    };

    function applyViewportPrefs() {
      if (!doc.documentElement) return;
      if (state.scalePct !== 100) {
        doc.documentElement.setAttribute('data-pcp-scale', String(state.scalePct));
        doc.documentElement.style.setProperty('--pcp-zoom', (state.scalePct / 100).toFixed(2));
      } else {
        doc.documentElement.removeAttribute('data-pcp-scale');
        doc.documentElement.style.removeProperty('--pcp-zoom');
      }
      doc.documentElement.setAttribute('data-pcp-layout', state.layout);
    }

    function formatClockNow() {
      const d = new Date();
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    }

    function checkOpenModalStrict() {
      // CRITICAL P0 FIX: ONLY match `.open` modals, NEVER bare `.evt-pick`!
      return !!doc.querySelector('#modal-root.open, #evt-pick.open');
    }

    function toggleWhatsNewPopover(forceClose = false) {
      if (popEl || forceClose) {
        popEl?.remove();
        popEl = null;
        markWhatsNewSeen();
        render(true);
        return;
      }
      popEl = doc.createElement('div');
      popEl.className = 'pcp-whatsnew-pop';
      popEl.innerHTML =
        `<div style="font-weight:700;margin-bottom:4px;color:var(--pcp-accent-emerald)">✦ Poke'Catch 规划器 v4.0.0 更新摘要</div>` +
        `<div>1. 全新「培养指南」五维具体收益与手头糖果预算分配</div>` +
        `<div>2. 地下与异色团战完整计入好友借出加成 + 老虎机极速停轮</div>` +
        `<div>3. 单一所有权零跳动深色卡片 + 修复 Firefox 悬浮时钟锁死</div>` +
        `<div style="margin-top:6px;text-align:right"><button type="button" class="pcp-btn-ghost" data-pcp-wn-close="1">知道了</button></div>`;
      popEl.addEventListener('click', () => {
        markWhatsNewSeen();
        popEl?.remove();
        popEl = null;
        render(true);
      });
      doc.body.appendChild(popEl);
    }

    function keepHudAboveMobileNav() {
      if (!rootEl) return;
      try {
        const nav = root.document.getElementById('tabs');
        const vh = root.innerHeight || 0;
        const vw = root.innerWidth || 0;
        let lift = null;
        if (nav && vw <= 768) {
          const r = nav.getBoundingClientRect();
          const cs = root.getComputedStyle(nav);
          const isBottomBar = r.height > 20 && r.width >= vw * 0.6 && r.bottom >= vh - 24 && r.top > vh * 0.5 && cs.display !== 'none' && cs.visibility !== 'hidden';
          if (isBottomBar) lift = Math.round(vh - r.top + 8);
        }
        if (lift != null) rootEl.style.setProperty('bottom', lift + 'px', 'important');
        else rootEl.style.removeProperty('bottom');
      } catch (_) {}
    }

    function ensureMounted() {
      if (rootEl && rootEl.isConnected) return rootEl;
      rootEl = doc.getElementById('pcp-v4-hud');
      if (!rootEl) {
        rootEl = doc.createElement('aside');
        rootEl.id = 'pcp-v4-hud';
        rootEl.className = 'pcp-hud-root';
        rootEl.setAttribute('data-pcp-owner', 'hud');
        (doc.body || doc.documentElement).appendChild(rootEl);
      }

      if (!rootEl.dataset.bound) {
        rootEl.dataset.bound = '1';
        rootEl.addEventListener('click', (ev) => {
          // CRITICAL P0 FIREFOX FIX: When in MINI mode, ANY click anywhere on the pill ALWAYS restores immediately!
          if (state.mini) {
            ev.preventDefault();
            ev.stopPropagation();
            state.mini = false;
            saveState(state);
            render(true);
            return;
          }

          const actEl = ev.target.closest?.('[data-hud-act]');
          if (!actEl) return;
          ev.preventDefault();
          ev.stopPropagation();
          const act = actEl.dataset.hudAct;

          if (act === 'open-guide') {
            root.PCP_SIDEBAR_NAV?.openHiTechTab?.('guide');
          } else if (act === 'whatsnew') {
            toggleWhatsNewPopover(false);
          } else if (act === 'scale-down') {
            state.scalePct = Math.max(80, state.scalePct - 5);
            saveState(state);
            applyViewportPrefs();
            render(true);
          } else if (act === 'scale-up') {
            state.scalePct = Math.min(125, state.scalePct + 5);
            saveState(state);
            applyViewportPrefs();
            render(true);
          } else if (act === 'layout') {
            const order = ['auto', 'tablet', 'phone'];
            state.layout = order[(order.indexOf(state.layout) + 1) % order.length];
            saveState(state);
            applyViewportPrefs();
            render(true);
          } else if (act === 'mini') {
            state.mini = true;
            saveState(state);
            render(true);
          }
        });
      }
      return rootEl;
    }

    function updateModelFromData(snap, guideBundle) {
      const clock = formatClockNow();
      if (!snap) {
        latestModel = { level: 'blue', text: '同步本地只读存档中…', clockText: clock };
        render(false);
        return;
      }

      const relay = guideBundle?.relayPrompt;
      const topPick = guideBundle?.morningOverview?.topTonightPicks?.[0];
      const smart = guideBundle?.smartCandy || (root.PCP_STATS_CANDY?.calculateFloatingCandyLine ? root.PCP_STATS_CANDY.calculateFloatingCandyLine(snap, {}) : null);
      const greenReady = smart?.passengers?.find(p => p.reachedGreen);

      if (relay?.active && relay.readyToSwapOut?.[0]) {
        const who = relay.readyToSwapOut[0];
        const nextNm = relay.suggestedNextTrainee ? ` → 换上 ${relay.suggestedNextTrainee.name}` : '';
        latestModel = {
          level: 'red',
          text: `接力提醒: ${who.name} ${who.reason}${nextNm}`,
          clockText: clock
        };
      } else if (greenReady) {
        latestModel = {
          level: 'yellow',
          text: `绿线就绪: #${greenReady.id} Lv.${greenReady.level} 已到吃糖线 · 可喂糖冲100`,
          clockText: clock
        };
      } else if (topPick) {
        latestModel = {
          level: 'blue',
          text: `今晚首推: ${topPick.name} (${topPick.actionLabel}) → ${topPick.concreteRewardText}`,
          clockText: clock
        };
      } else {
        const nearest = smart?.passengers?.filter(p => p.etaMinutes > 0).sort((a, b) => a.etaMinutes - b.etaMinutes)[0];
        const etaStr = nearest ? `最近绿线 ${nearest.etaMinutes}分` : `精灵 ${(snap.mons || []).length} 只`;
        latestModel = {
          level: 'blue',
          text: `${etaStr} · 点此打开培养指南`,
          clockText: clock
        };
      }
      render(false);
    }

    function render(force = false) {
      const el = ensureMounted();
      if (!el) return;

      el.classList.toggle('is-hidden', !!state.hidden);
      if (state.hidden) return;

      const modalBehind = checkOpenModalStrict();
      el.classList.toggle('is-modal-behind', modalBehind);
      el.classList.toggle('is-mini', !!state.mini);
      // Enforce anti-lockout invariants on every render!
      el.style.pointerEvents = 'auto';
      el.style.opacity = '1';
      keepHudAboveMobileNav();

      const showDot = !hasSeenWhatsNew();
      const layoutLabel = state.layout === 'tablet' ? '平板' : state.layout === 'phone' ? '手机' : '自适应';
      const fp = `${state.mini}|${state.scalePct}|${state.layout}|${showDot}|${latestModel.level}|${latestModel.text}|${state.mini ? latestModel.clockText : ''}`;
      if (!force && fp === lastFingerprint) return;
      lastFingerprint = fp;

      const lightsHtml =
        `<span class="pcp-hud-lights" aria-label="状态指示灯">` +
        `<span class="pcp-light red${latestModel.level === 'red' ? ' on' : ''}"></span>` +
        `<span class="pcp-light yellow${latestModel.level === 'yellow' ? ' on' : ''}"></span>` +
        `<span class="pcp-light blue${latestModel.level === 'blue' ? ' on' : ''}"></span>` +
        `</span>`;

      if (state.mini) {
        const clock = latestModel.clockText || formatClockNow();
        el.innerHTML = `${lightsHtml}<span style="font-weight:700">${clock} · 点此展开</span>`;
        return;
      }

      el.innerHTML =
        lightsHtml +
        (showDot ? `<span class="pcp-whatsnew-dot" data-hud-act="whatsnew" title="v4.0.0 新功能提示"></span>` : '') +
        `<span class="pcp-hud-summary" data-hud-act="open-guide" title="打开培养指南">${latestModel.text}</span>` +
        `<span class="pcp-hud-ctrls">` +
        `<button type="button" class="pcp-hud-btn hide-xs" data-hud-act="scale-down" title="缩小界面">−</button>` +
        `<span class="hide-xs" style="font-size:10.5px;color:var(--pcp-text-muted);padding:0 2px">${state.scalePct}%</span>` +
        `<button type="button" class="pcp-hud-btn hide-xs" data-hud-act="scale-up" title="放大界面">+</button>` +
        `<button type="button" class="pcp-hud-btn" data-hud-act="layout" title="切换平板/手机布局">${layoutLabel}</button>` +
        `<button type="button" class="pcp-hud-btn" data-hud-act="mini" title="收起为MINI胶囊">MINI</button>` +
        `</span>`;
    }

    applyViewportPrefs();
    render(true);
    root.addEventListener?.('resize', () => keepHudAboveMobileNav(), { passive: true });
    root.addEventListener?.('orientationchange', () => setTimeout(keepHudAboveMobileNav, 150), { passive: true });

    // Lightweight 30s clock & strict `.open` modal check
    const clockTimer = setInterval(() => {
      latestModel.clockText = formatClockNow();
      render(false);
    }, 30000);

    return {
      isHidden: () => !!state.hidden,
      setHidden: (flag) => {
        state.hidden = !!flag;
        if (!state.hidden) state.mini = false;
        saveState(state);
        render(true);
        root.PCP_SIDEBAR_NAV?.syncHudToggleButton?.();
      },
      setMini: (flag) => {
        state.mini = !!flag;
        saveState(state);
        render(true);
      },
      getPrefs: () => ({ ...state }),
      setScale: (pct) => {
        state.scalePct = Math.max(80, Math.min(125, +pct || 100));
        saveState(state);
        applyViewportPrefs();
        render(true);
      },
      setLayout: (mode) => {
        if (['auto', 'tablet', 'phone'].includes(mode)) {
          state.layout = mode;
          saveState(state);
          applyViewportPrefs();
          render(true);
        }
      },
      updateModelFromData,
      render,
      destroy: () => clearInterval(clockTimer)
    };
  }

  root.PCP_HUD = { createHudController };
})(typeof globalThis !== 'undefined' ? globalThis : this);

;
/* --- MODULE: content/slot-turbo.js --- */
/**
 * Poke'Catch Planner v4.0.0 — Auto Slot Machine Turbo Controller (`slot-turbo.js`)
 * Implements Sections 7.1, 8.1, 14.1:
 *   1. Cross-`bet × lines` deterministic `fixedRoll("slot", "${bet}x${lines}:${wt}", reelIdx)` lookahead.
 *   2. Quick-Stop (`ds?.()`) Turbo Reel Skip: clicks the spin button during `tt === true` reel spin
 *      to cancel the `650ms / 330ms / 1700ms` per-reel wait timers, cutting runtime to ~20–30%!
 *   3. B-01 Fix: ZERO `wildFresh` false blocks when background adventure battles update save!
 *   4. B-02 Fix: ZERO `window.blur` or `!document.hasFocus()` cancellation!
 *   5. B-03 Fix: Safe `16.3M` compact money parsing via `PCP_RNG.parseCompactNumber`.
 *   6. Tiny non-intrusive `pachi`/`mys` & `pushsky` deterministic PRNG badges on the Casino bar.
 *   7. ZERO legacy 8-hour AFK code!
 */
(function (root) {
  'use strict';

  const RNG = root.PCP_RNG;
  const PLANNER = root.PCP_SLOT_PLANNER;

  let activeRun = null;
  let budgetPct = 100;
  let statusNotice = '';
  let cachedPlan = null;
  let cachedPlanSig = '';

  function readSafeMoney(snap, doc) {
    if (snap && Number.isFinite(+snap.money) && +snap.money >= 0) {
      return +snap.money;
    }
    const moneyEl = doc?.getElementById('money');
    if (moneyEl) {
      const parsed = RNG?.parseCompactNumber ? RNG.parseCompactNumber(moneyEl.textContent) : null;
      if (Number.isFinite(parsed)) return parsed;
    }
    return 0;
  }

  function getPlanForSnap(snap, doc) {
    if (!PLANNER || !snap) return null;
    const money = readSafeMoney(snap, doc);
    const sqSig = JSON.stringify(snap.casino?.sq || {});
    const sig = `${snap.seed?.since}:${snap.seed?.id}|${money}|${budgetPct}|${sqSig}`;
    if (cachedPlan && cachedPlanSig === sig) return cachedPlan;
    cachedPlan = PLANNER.planOptimalCrossBucketSpins(snap, {
      money,
      budgetPct,
      lineChoices: [3],
      horizon: 40,
      maxSpins: 60
    });
    cachedPlanSig = sig;
    return cachedPlan;
  }

  function findCasinoControls(screen) {
    if (!screen) return null;
    const multBtn =
      screen.querySelector('.cs-mult, [data-cs-mult], .cs-slots button.ghost') ||
      [...screen.querySelectorAll('button')].find(b => /^×?\s*(1|5|10|50|100|250)\b/.test((b.textContent || '').trim()));
    const spinBtn =
      screen.querySelector('.cs-spin, .cs-bet, [data-cs-spin], .cs-slots button.gold') ||
      [...screen.querySelectorAll('button')].find(b => /spin|jouer|摇|下注|cs-betv/i.test(b.innerHTML || b.textContent || ''));
    const strips = screen.querySelectorAll('.cs-slots .cs-reels .cs-strip');
    return { multBtn, spinBtn, strips };
  }

  function parseButtonMult(btn) {
    if (!btn) return null;
    const m = /(1|5|10|50|100|250)/.exec(btn.textContent || '');
    return m ? +m[1] : null;
  }

  function stopTurboRun(reason = '') {
    if (activeRun) {
      if (activeRun.timer) clearTimeout(activeRun.timer);
      activeRun = null;
    }
    statusNotice = reason;
    root.PCP_NATIVE_CARDS?.refreshSlot?.('casino');
  }

  /**
   * Executes one deterministic spin + 3 quick-stop (`ds?.()`) taps without racing past `tt` reset!
   */
  function stepTurboLoop() {
    const run = activeRun;
    if (!run) return;
    const doc = root.document;
    const screen = doc?.querySelector('#screen-casino.active');
    if (!screen) {
      stopTurboRun('已离开游戏城，自动暂停');
      return;
    }

    // Advance queue to next non-empty bucket pick
    while (run.queue.length > 0 && run.queue[0].remaining <= 0) {
      run.queue.shift();
    }
    if (!run.queue.length) {
      stopTurboRun(`已完成 ${run.completedSpins} 把极速摇奖（预计收获 +${run.expectedCoins} 币）`);
      return;
    }

    const ctrls = findCasinoControls(screen);
    if (!ctrls?.spinBtn || !ctrls?.multBtn) {
      statusNotice = '请切到老虎机子页再启动';
      activeRun = null;
      root.PCP_NATIVE_CARDS?.refreshSlot?.('casino');
      return;
    }

    // If spin is currently animating (`multBtn.disabled === true`), send quick-stop tap (`ds?.()`) on `spinBtn`!
    if (ctrls.multBtn.disabled) {
      if (run.quickTapsSent < 3) {
        run.quickTapsSent++;
        try { ctrls.spinBtn.click(); } catch (_) {}
        run.timer = setTimeout(stepTurboLoop, 70);
        return;
      }
      // Wait cleanly for animation completion `Ft` (`!multBtn.disabled`)
      run.timer = setTimeout(stepTurboLoop, 55);
      return;
    }

    // Ready for next spin! Cycle multiplier button to target `bet`
    const targetPick = run.queue[0];
    for (let guard = 0; guard < 8 && parseButtonMult(ctrls.multBtn) !== targetPick.bet; guard++) {
      ctrls.multBtn.click();
    }
    if (parseButtonMult(ctrls.multBtn) !== targetPick.bet) {
      stopTurboRun('倍率切换未就绪，已安全停手');
      return;
    }

    // Fire spin & schedule first quick-stop tap right after all 3 reels launch (~140ms)
    targetPick.remaining--;
    run.completedSpins++;
    run.quickTapsSent = 0;
    statusNotice = `极速摇奖中：×${targetPick.bet}（已完成 ${run.completedSpins}/${run.totalSpins} 把）`;
    root.PCP_NATIVE_CARDS?.refreshSlot?.('casino');

    try { ctrls.spinBtn.click(); } catch (_) {}
    const firstQuickDelay = targetPick.bet >= 100 ? 45 : targetPick.bet >= 50 ? 60 : 125;
    run.timer = setTimeout(stepTurboLoop, firstQuickDelay);
  }

  function toggleTurboRun() {
    if (activeRun) {
      stopTurboRun('已手动停止');
      return;
    }
    const snap = root.PCP_V4?.syncSnapshot?.() || root.PCP_V4?.getSnapshot?.();
    const plan = getPlanForSnap(snap, root.document);
    if (!plan || !plan.picks.length) {
      statusNotice = '当前预算不足 1 把（需 ≥2,500 金币）';
      root.PCP_NATIVE_CARDS?.refreshSlot?.('casino');
      return;
    }

    // NOTE: Deliberately ZERO `wildFresh()` check and ZERO `window.blur` listener (fixes B-01 & B-02)!
    activeRun = {
      totalSpins: plan.totalSpins,
      completedSpins: 0,
      expectedCoins: plan.totalCoins,
      quickTapsSent: 0,
      queue: plan.picks.map(p => ({ bet: p.bet, lines: p.lines, remaining: p.steps })),
      timer: null
    };
    stepTurboLoop();
  }

  function cycleBudgetPct() {
    const steps = [25, 50, 100];
    budgetPct = steps[(steps.indexOf(budgetPct) + 1) % steps.length];
    cachedPlanSig = '';
    root.PCP_NATIVE_CARDS?.refreshSlot?.('casino');
  }

  function renderCasinoSlotHtml(snap, badges) {
    const plan = getPlanForSnap(snap, root.document);
    const mysNext = badges?.pachiMys?.[0] || PLANNER?.predictNextMysteryPrizes?.(snap, 1)?.[0];
    const pushNext = badges?.pushSky?.[0] || PLANNER?.predictNextPushSkyDrops?.(snap, 1)?.[0];

    const planSummary = plan && plan.picks.length
      ? `跨档最优: ${plan.picks.slice(0, 3).map(p => `×${p.bet}·${p.steps}把`).join(' + ')} → 预计 <b style="color:var(--pcp-accent-emerald)">+${plan.totalCoins} 币</b>` +
        (plan.totalSevens > 0 ? ` <span class="pcp-badge-warn">含777大奖×${plan.totalSevens}</span>` : '') +
        ` <span style="color:var(--pcp-text-muted)">(极速停轮耗时 ~${(plan.timing.quickStopWallMs / 1000).toFixed(1)}s)</span>`
      : '金币不足或等待同步存档';

    const rngBadges =
      (mysNext ? `<span class="pcp-badge-rng" title="弹珠机下一神秘奖">弹珠神秘: ${mysNext.name}</span>` : '') +
      (pushNext ? `<span class="pcp-badge-rng" title="推币机下一天降奖励">推币天降: ${pushNext.name}</span>` : '');

    return (
      `<div class="pcp-slot-bar">` +
      `<div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;min-width:0">` +
      `<span class="pcp-slot-title">🎰 极速老虎机</span>` +
      `<button type="button" class="pcp-btn-ghost" data-slot-act="budget">预算 ${budgetPct}%</button>` +
      `<span>${statusNotice || planSummary}</span>` +
      rngBadges +
      `</div>` +
      `<button type="button" class="pcp-btn-primary${activeRun ? ' is-running' : ''}" data-slot-act="toggle">` +
      (activeRun ? '停止摇奖' : '⚡ 一键极速开摇') +
      `</button>` +
      `</div>`
    );
  }

  function handleSlotClick(ev) {
    const btn = ev.target.closest?.('[data-slot-act]');
    if (!btn) return false;
    ev.preventDefault();
    ev.stopPropagation();
    const act = btn.dataset.slotAct;
    if (act === 'toggle') toggleTurboRun();
    else if (act === 'budget') cycleBudgetPct();
    return true;
  }

  root.PCP_SLOT_TURBO = Object.freeze({
    readSafeMoney,
    getPlanForSnap,
    toggleTurboRun,
    stopTurboRun,
    cycleBudgetPct,
    renderCasinoSlotHtml,
    handleSlotClick,
    isRunning: () => !!activeRun
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);

;
/* --- MODULE: content/native-cards.js --- */
/**
 * Poke'Catch Planner v4.0.0 — Strict Single-Ownership Native Embedded Cards Registry (`native-cards.js`)
 *
 * ARCHITECTURAL MANDATE (Section 2 POK-94 Fix & Section 10.1):
 *   - Every native screen mount point has EXACTLY ONE owner entry in `SLOT_REGISTRY`!
 *   - ZERO dual-ownership DOM fights (`game.js` vs `hitech319.js` `dropOwned(raid, 'raid8')` ~326px jump eliminated 100%).
 *   - Every card updates idempotently in place via content-fingerprint diffing (NEVER remove-then-reinsert!).
 *   - Auto-hides 100% completed collections/puzzles/dailies into a tiny `已完成 (N)` toggle & skips background compute!
 */
(function (root) {
  'use strict';

  const ICON = () => root.PCP_MON_ICON;
  const STATS = () => root.PCP_STATS_CANDY;
  const ACTIONS = () => root.PCP_ACTIONS;

  // Official LegendZones inline puzzle catalog (supports BOTH chapter # AND Z377 / legend ID!)
  const RIDDLE_CATALOG = Object.freeze([
    { key: 'regirock', legend: 377, chapter: 36, title: '雷吉洛克（沙漠遗迹）', answer: '点「展示宝可梦」→ 选任意格斗系（如怪力/修建老匠），切勿点等待' },
    { key: 'regice', legend: 378, chapter: 32, title: '雷吉艾斯（小岛横穴）', answer: '点「等待」原地等倒计时结束，期间切勿展示宝可梦或离开' },
    { key: 'registeel', legend: 379, chapter: 37, title: '雷吉斯奇鲁（古代墓穴）', answer: '点「展示宝可梦」→ 选任意飞行系（如七夕青鸟/烈箭鹰）' },
    { key: 'regigigas', legend: 486, chapter: 64, title: '雷吉奇卡斯（雪峰神殿）', answer: '当前队伍同时带上雷吉洛克+雷吉艾斯+雷吉斯奇鲁 → 点「展示宝可梦」任选其一' },
    { key: 'keldeo', legend: 647, chapter: 74, title: '凯路迪欧（雪花湿地）', answer: '当前队伍同时带上勾帕路翁+代拉基翁+毕力吉翁 → 点「展示宝可梦」任选其一' },
    { key: 'landorus', legend: 645, chapter: 83, title: '土地云（丰饶之祠）', answer: '当前队伍同时带上龙卷云+雷电云 → 点「展示宝可梦」任选其一' }
  ]);

  const SLOT_REGISTRY = new Map();
  const slotElements = new Map();
  const slotFingerprints = new Map();

  let sharedState = {
    guide: null,
    forecast: null,
    ug: null,
    blocToday: null,
    candyToday: null,
    dailyRaid: null,
    npcTrades: null,
    advPopOpen: false
  };

  function registerSlot(slotId, spec) {
    if (SLOT_REGISTRY.has(slotId)) {
      throw new Error(`[PCP_NATIVE_CARDS] Duplicate slot ownership forbidden: ${slotId}`);
    }
    SLOT_REGISTRY.set(slotId, Object.freeze({ slotId, ...spec }));
  }

  function parseMapStageAttr(rawAttr) {
    if (!rawAttr) return { chapter: null, legend: null };
    const s = String(rawAttr).trim();
    // Z377 fix: handle `data-ch="Z377"` AND numeric `data-ch="36"`!
    const zMatch = /^[zZ](\d+)$/.exec(s);
    if (zMatch) return { chapter: null, legend: +zMatch[1] };
    const n = Number(s);
    return Number.isInteger(n) ? { chapter: n, legend: null } : { chapter: null, legend: null };
  }

  function findRiddleForContext(doc, snap) {
    const mapScreen = doc.querySelector('#screen-map.active');
    if (mapScreen) {
      const selRow = mapScreen.querySelector('.mp-row.sel[data-ch]');
      if (selRow) {
        const parsed = parseMapStageAttr(selRow.dataset.ch);
        const hit = parsed.legend
          ? RIDDLE_CATALOG.find(r => r.legend === parsed.legend)
          : RIDDLE_CATALOG.find(r => r.chapter === parsed.chapter);
        if (hit) return { anchor: selRow, position: 'after', riddle: hit };
      }
      const selZoneBtn = mapScreen.querySelector('.mp-go[data-zone].sel, .mp-row.sel .mp-go[data-zone]');
      if (selZoneBtn) {
        const hit = RIDDLE_CATALOG.find(r => r.legend === +selZoneBtn.dataset.zone);
        if (hit) return { anchor: selZoneBtn.closest('.mp-row') || selZoneBtn, position: 'after', riddle: hit };
      }
    }
    const scene = doc.querySelector('#arena .rd-scene, #screen-adventure.active .rd-scene');
    if (scene) {
      const rk = snap?.cur?.riddle;
      const zid = +(snap?.cur?.zone || 0);
      const hit = RIDDLE_CATALOG.find(r => r.key === rk || r.legend === zid);
      if (hit) return { anchor: scene, position: 'after', riddle: hit };
    }
    return null;
  }

  function ensureSlotMounted(slotId, anchor, position = 'prepend') {
    const doc = root.document;
    if (!doc || !anchor) return null;
    let el = slotElements.get(slotId) || doc.querySelector(`[data-pcp-slot="${slotId}"]`);
    if (!el) {
      el = doc.createElement(position === 'inline' ? 'span' : 'section');
      el.dataset.pcpSlot = slotId;
      el.className = position === 'inline' ? 'pcp-adv-bag-pill' : 'pcp-native-slot';
      slotElements.set(slotId, el);
    }

    // Reposition ONLY if not already at exact target position (NEVER remove-then-reinsert!)
    if (position === 'after') {
      if (el.previousElementSibling !== anchor) anchor.after(el);
    } else if (position === 'before') {
      if (el.nextElementSibling !== anchor) anchor.before(el);
    } else if (position === 'inline') {
      if (el.parentElement !== anchor) anchor.appendChild(el);
    } else {
      if (el.parentElement !== anchor || anchor.firstElementChild !== el) {
        anchor.prepend(el);
      }
    }
    return el;
  }

  function patchSlotHtml(slotId, el, html) {
    if (!el) return;
    if (!html) {
      el.classList.add('is-empty');
      return;
    }
    el.classList.remove('is-empty');
    if (slotFingerprints.get(slotId) === html) return; // Idempotent 0-mutation fast path!
    slotFingerprints.set(slotId, html);
    el.innerHTML = html;
  }

  function renderDoseShort(dose) {
    if (!dose) return '无需吃糖';
    const p = [];
    if (dose.big > 0) p.push(`大×${dose.big}`);
    if (dose.xl > 0) p.push(`XL×${dose.xl}`);
    if (dose.rare > 0) p.push(`神奇×${dose.rare}`);
    if (!p.length && dose.m > 0) p.push(`M×${dose.m}`);
    return p.length ? `${p.join('+')}→100` : '已备齐';
  }

  // =========================================================================
  // REGISTER ALL SINGLE-OWNERSHIP NATIVE SCREEN SLOTS
  // =========================================================================

  // 1. Team Screen (`#screen-team`): Horizontal Green-Line Card (Excludes Carry!) + Idle Max-Level Relay Prompt
  registerSlot('team-green', {
    screenSelector: '#screen-team.active',
    resolveAnchor(doc) {
      const teamList = doc.querySelector('#screen-team #team-list, #screen-team #team-slots');
      if (teamList) return { anchor: teamList, position: 'after' };
      const pcPanel = doc.querySelector('#screen-team #pc-panel, #screen-team #pc-grid');
      return pcPanel ? { anchor: pcPanel, position: 'before' } : null;
    },
    render(snap) {
      if (!snap || !STATS()) return '';
      const ic = ICON();
      const smart = sharedState.guide?.smartCandy || STATS().calculateFloatingCandyLine(snap, {});
      const relay = sharedState.guide?.relayPrompt || null;
      const linesStr = smart.lines.map((lv, rk) => `${rk}阶:${lv}`).join(' / ');

      const cells = smart.passengers.map((p) => {
        const nm = ic ? ic.nameOf(p.id) : `#${p.id}`;
        const sprite = ic ? ic.renderIconHtml(p.id, { shiny: p.shiny, size: 26, name: nm }) : '';
        const eta = p.reachedGreen
          ? `<span style="color:var(--pcp-accent-emerald);font-weight:700">已到绿线 Lv.${p.greenLine}</span>`
          : `距 Lv.${p.greenLine} 约 <b>${p.etaMinutes < 60 ? p.etaMinutes + '分' : (p.etaMinutes / 60).toFixed(1) + '时'}</b>`;
        return (
          `<div class="pcp-green-cell${p.reachedGreen ? ' is-ready' : ''}">` +
          sprite +
          `<div class="pcp-green-meta">` +
          `<div class="l1">${nm} <span style="color:var(--pcp-text-muted);font-weight:500">Lv${p.level}·${p.rank}阶</span></div>` +
          `<div class="l2">${eta} · ${renderDoseShort(p.doseFromGreen)}</div>` +
          `</div>` +
          `</div>`
        );
      }).join('');

      let relayHtml = '';
      if (relay?.active && relay.readyToSwapOut?.length) {
        const doneMon = relay.readyToSwapOut[0];
        const nextMon = relay.suggestedNextTrainee;
        const nextChip = nextMon && ic ? ic.renderMonChipHtml(nextMon, { size: 20 }) : '';
        relayHtml =
          `<div class="pcp-relay-banner">` +
          `<span class="pcp-badge-warn">满级接力</span>` +
          `<span>队内 <b>${doneMon.name}</b> ${doneMon.reason}</span>` +
          (nextMon
            ? `<span>→ 推荐接力 #1：${nextChip} <span style="color:var(--pcp-accent-emerald)">${nextMon.concreteRewardText || ''}</span></span>`
            : '') +
          `</div>`;
      }

      return (
        `<div class="pcp-slot-head">` +
        `<span class="pcp-slot-title">🍬 还有多久到绿线 <span style="font-weight:500;color:var(--pcp-text-muted)">(已排除1号位车头 · ${linesStr})</span></span>` +
        `<span class="pcp-badge-em">神奇糖 ${smart.stock.rawRare} 颗</span>` +
        `</div>` +
        (cells
          ? `<div class="pcp-team-green-grid">${cells}</div>`
          : `<div style="color:var(--pcp-text-muted);margin-top:4px">当前除车头外暂无未满级练级乘客</div>`) +
        relayHtml
      );
    }
  });

  // 2. Adventure Screen (`#screen-adventure`): Compact Green-Line Pill Near Bag (Popover = ZERO height shift!)
  registerSlot('adventure-bag', {
    screenSelector: '#screen-adventure.active',
    resolveAnchor(doc) {
      const bagBtn = doc.querySelector('#screen-adventure [data-bag], #screen-adventure #btn-bag, #screen-adventure .adv-bar, #screen-adventure .adv-actions');
      if (!bagBtn) return null;
      const host = bagBtn.matches('.adv-bar, .adv-actions') ? bagBtn : bagBtn.parentElement;
      return host ? { anchor: host, position: 'inline' } : null;
    },
    render(snap) {
      if (!snap || !STATS()) return '';
      const ic = ICON();
      const smart = sharedState.guide?.smartCandy || STATS().calculateFloatingCandyLine(snap, {});
      const ready = smart.passengers.find(p => p.reachedGreen);
      const nearest = ready || smart.passengers.slice().sort((a, b) => a.etaMinutes - b.etaMinutes)[0];
      if (!nearest) return `<span>🍬 绿线：全队满级</span>`;

      const sprite = ic ? ic.renderIconHtml(nearest.id, { shiny: nearest.shiny, size: 18 }) : '';
      const label = nearest.reachedGreen
        ? `<span style="color:var(--pcp-accent-emerald)">已到线可喂糖</span>`
        : `${nearest.etaMinutes}分到Lv${nearest.greenLine}`;

      let popHtml = '';
      if (sharedState.advPopOpen) {
        const rows = smart.passengers.map(p =>
          `<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:3px 0">` +
          `<span>${ic ? ic.renderIconHtml(p.id, { shiny: p.shiny, size: 18 }) : ''} ${ic ? ic.nameOf(p.id) : '#' + p.id} Lv${p.level}</span>` +
          `<span style="color:var(--pcp-accent-emerald)">${p.reachedGreen ? '已到绿线' : p.etaMinutes + '分'} · ${renderDoseShort(p.doseFromGreen)}</span>` +
          `</div>`
        ).join('');
        popHtml = `<div class="pcp-adv-pop"><div style="font-weight:700;margin-bottom:4px">队伍绿线速览（已排除车头）</div>${rows}</div>`;
      }

      return `${sprite}<span>绿线 ${label}</span>${popHtml}`;
    }
  });

  // 3. Map & Adventure Riddle Inline Banner (Fixes Z377 + Auto-hides completed one-time puzzles!)
  registerSlot('inline-riddle', {
    screenSelector: '#screen-map.active, #screen-adventure.active',
    resolveAnchor(doc, snap) {
      const ctx = findRiddleForContext(doc, snap);
      return ctx ? { anchor: ctx.anchor, position: ctx.position, riddle: ctx.riddle } : null;
    },
    render(snap, resolved) {
      const riddle = resolved?.riddle;
      if (!riddle) return '';
      const caught = new Set(snap?.dexCaught || []);
      if (caught.has(riddle.legend)) {
        // Auto-hide completed one-time puzzle into tiny collapsed toggle!
        return (
          `<details class="pcp-done-toggle">` +
          `<summary>✓ 已完成解谜：${riddle.title}</summary>` +
          `<div style="margin-top:4px;color:var(--pcp-text-secondary)">${riddle.answer}</div>` +
          `</details>`
        );
      }
      return (
        `<div class="pcp-slot-head">` +
        `<span class="pcp-slot-title">🏛️ ${riddle.title}</span>` +
        `<span class="pcp-badge-warn">石门解谜</span>` +
        `</div>` +
        `<div style="margin-top:3px;color:var(--pcp-accent-emerald);font-weight:600">${riddle.answer}</div>`
      );
    }
  });

  // 4. Trade Screen (`#screen-trade`): De-lagged Upcoming NPC Trade Forecast with Sprite Icons
  registerSlot('trade-npc', {
    screenSelector: '#screen-trade.active',
    resolveAnchor(doc) {
      const host = doc.querySelector('#screen-trade .tr-panel, #screen-trade #trade-root, #screen-trade');
      return host ? { anchor: host, position: 'prepend' } : null;
    },
    render(snap) {
      if (!snap) return '';
      const ic = ICON();
      const trades = sharedState.npcTrades;
      const upcoming = (trades?.rows || []).slice(0, 8);
      const chips = upcoming.map((r) => {
        const icon = r.id > 0 && ic ? ic.renderIconHtml(r.id, { shiny: r.shiny, size: 22, name: r.name }) : '';
        const badge = r.missing ? `<span style="color:var(--pcp-accent-emerald)">缺</span>` : '';
        return (
          `<span class="pcp-mon-chip">` +
          icon +
          `<span>${r.name}${r.shiny ? '✦' : ''}</span>` +
          `<span style="color:var(--pcp-text-muted)">${r.inMinutes <= 0 ? '已上架' : r.inMinutes + '分后'}</span>` +
          badge +
          `</span>`
        );
      }).join('');

      return (
        `<div class="pcp-slot-head">` +
        `<span class="pcp-slot-title">🔄 未来3小时 NPC 上架交换预告 <span style="font-weight:500;color:var(--pcp-text-muted)">(世界挂单占用 ${snap.worldOuts || 0})</span></span>` +
        `<span class="pcp-badge-em">零延迟小时缓存</span>` +
        `</div>` +
        (chips
          ? `<div class="pcp-lineup-wrap">${chips}</div>`
          : `<div style="color:var(--pcp-text-muted);margin-top:3px">${trades?.error || '正在同步本小时 NPC 报价序列…'}</div>`)
      );
    }
  });

  // 5. Pension Screen (`#screen-pension`): 24-Egg Forecast + Auto-Hide Spiky Pichu + Daycare Countdowns
  registerSlot('pension-eggs', {
    screenSelector: '#screen-pension.active',
    resolveAnchor(doc) {
      const top = doc.querySelector('#screen-pension .pen-top');
      if (top) return { anchor: top, position: 'after' };
      const host = doc.querySelector('#screen-pension .pen-panel, #screen-pension');
      return host ? { anchor: host, position: 'prepend' } : null;
    },
    render(snap) {
      if (!snap) return '';
      const ic = ICON();
      const pen = snap.pension || { mons: [], eggs: [], k: 0 };
      const pichuDone = (snap.dexCaught || []).includes(17201) || (snap.mons || []).some(m => m.i === 17201);
      const roll = root.PCP_RNG?.mkRoll ? root.PCP_RNG.mkRoll(root.PCP_RNG.CS_HASH_KEY, snap.seed?.since, snap.seed?.id) : null;

      // Deterministic 24-egg table preview
      const eggChips = [];
      const baseK = pen.k || 0;
      for (let idx = 0; idx < 24; idx++) {
        const k = baseK + idx;
        const rSpiky = roll ? roll('egg', k, 1) : 1;
        const rShiny = roll ? roll('egg', k, 2) : 1;
        const isSpiky = !pichuDone && rSpiky < 0.01;
        const isLocalShiny = !snap.eggServer && rShiny < (1 / 512);
        if (isSpiky || isLocalShiny || idx < 6) {
          eggChips.push(
            `<span class="pcp-mon-chip">` +
            `<span>#${idx + 1}</span>` +
            (isSpiky ? `<b style="color:var(--pcp-accent-amber)">刺刺耳!</b>` : '') +
            (isLocalShiny ? `<b style="color:var(--pcp-accent-emerald)">闪光!</b>` : `<span style="color:var(--pcp-text-muted)">普通</span>`) +
            `</span>`
          );
        }
      }

      const monChips = (pen.mons || []).map((pm) => {
        const remLv = Math.max(0, 100 - (pm.level || 1));
        const etaMin = remLv * 8;
        return ic
          ? ic.renderMonChipHtml({ id: pm.id, shiny: pm.shiny, level: pm.level, rank: pm.rank, name: `${ic.nameOf(pm.id)} (${remLv ? etaMin + '分满' : '已满'})` }, { showLevel: true })
          : '';
      }).join('');

      return (
        `<div class="pcp-slot-head">` +
        `<span class="pcp-slot-title">🥚 饲育屋24蛋预测与寄养倒计时 <span style="font-weight:500;color:var(--pcp-text-muted)">(在槽 ${pen.eggs?.length || 0} 颗${snap.eggServer ? ' · 联网蛋闪孵化结算' : ''})</span></span>` +
        (!pichuDone ? `<span class="pcp-badge-warn">刺刺耳皮丘追踪中</span>` : `<span class="pcp-badge-em">刺刺耳已毕业自动隐藏</span>`) +
        `</div>` +
        (monChips ? `<div class="pcp-lineup-wrap">${monChips}</div>` : '') +
        `<div class="pcp-lineup-wrap" style="margin-top:5px">${eggChips.slice(0, 10).join('')}</div>`
      );
    }
  });

  // 6. Casino Screen (`#screen-casino`): Auto Slot Machine Turbo Bar + `pachi`/`mys` & `pushsky` badges
  registerSlot('casino', {
    screenSelector: '#screen-casino.active',
    resolveAnchor(doc) {
      const host = doc.querySelector('#screen-casino .cs-panel, #screen-casino #cs-root, #screen-casino');
      return host ? { anchor: host, position: 'prepend' } : null;
    },
    render(snap) {
      if (!root.PCP_SLOT_TURBO) return '';
      return root.PCP_SLOT_TURBO.renderCasinoSlotHtml(snap, sharedState.forecast?.fixedRollBadges);
    }
  });

  // 7. Underground Screen (`#screen-underground`): FriendLend `fb` Team + `fossil`/`geode0..4` Badges + Auto-Hide Plates
  registerSlot('underground', {
    screenSelector: '#screen-underground.active',
    resolveAnchor(doc) {
      const host = doc.querySelector('#screen-underground .ug-panel, #screen-underground #ug-root, #screen-underground');
      return host ? { anchor: host, position: 'prepend' } : null;
    },
    render(snap) {
      if (!snap) return '';
      const ic = ICON();
      const ugRes = sharedState.ug;
      const badges = sharedState.forecast?.fixedRollBadges;
      const platesCount = (snap.under?.plates || []).length;
      const platesDone = platesCount >= 17;

      const firstTeam = ugRes?.schedule?.[0] || ugRes?.optimal || null;
      const teamChips = (firstTeam?.team || []).map(m => ic ? ic.renderMonChipHtml(m) : '').join('');

      const fossilBadge = badges?.fossil ? `<span class="pcp-badge-rng">${badges.fossil.badgeText}</span>` : '';
      const geodeBadges = (badges?.geodes || [])
        .filter(g => g.held > 0)
        .slice(0, 2)
        .map(g => `<span class="pcp-badge-rng">${g.badgeText}</span>`)
        .join('');

      return (
        `<div class="pcp-slot-head">` +
        `<span class="pcp-slot-title">⛏️ 地下最优解${firstTeam?.fb > 0 ? ` <span class="pcp-badge-em">含好友掉落 +${Math.round(firstTeam.fb * 100)}%</span>` : ''}</span>` +
        `<span style="display:inline-flex;gap:4px;flex-wrap:wrap">${fossilBadge}${geodeBadges}</span>` +
        `</div>` +
        (teamChips ? `<div class="pcp-lineup-wrap">${teamChips}</div>` : `<div style="color:var(--pcp-text-muted)">正在计算含好友借出的地下最优三元组…</div>`) +
        (platesDone
          ? `<details class="pcp-done-toggle"><summary>✓ 已完成 (1)：阿尔宙斯17石板已齐（已跳过石板搜寻计算）</summary></details>`
          : `<div style="margin-top:4px;font-size:11px;color:var(--pcp-text-secondary)">石板收集进度：${platesCount}/17</div>`)
      );
    }
  });

  // 8. Raid / Events Screen (`#screen-raid`): SINGLE OWNER (Fixes POK-94 ~326px jump!) + Auto-Hide Completed Dailies/MegaStones
  registerSlot('raid-hub', {
    screenSelector: '#screen-raid.active',
    resolveAnchor(doc) {
      const host = doc.querySelector('#screen-raid #raid-root, #screen-raid');
      return host ? { anchor: host, position: 'prepend' } : null;
    },
    render(snap) {
      if (!snap) return '';
      const ic = ICON();
      const comp = sharedState.guide?.completionRegistry;
      const candy = sharedState.candyToday;
      const bloc = sharedState.blocToday?.solution;
      const raid = sharedState.dailyRaid?.optimal;
      const mraids = (sharedState.forecast?.fixedRollBadges?.mraids || []).filter(m => m.nextIsShiny || m.dropsStoneNext).slice(0, 2);

      const mraidBadges = mraids.map(m =>
        `<span class="pcp-badge-rng">${m.zh}: 下把${m.nextIsShiny ? '必闪' : ''}${m.dropsStoneNext ? '掉石' : ''}</span>`
      ).join('');

      const activeLines = [];
      if (candy?.team?.length && !(comp?.completedDailies || []).some(d => d.key === 'candy')) {
        activeLines.push(
          `<div style="margin-top:4px"><b style="color:var(--pcp-accent-emerald)">糖厂今日[${candy.typeZh}] 约${Math.round(candy.avgFloor)}层</b>：` +
          `${candy.team.slice(0, 6).map(m => ic ? ic.renderMonChipHtml(m, { size: 20 }) : '').join(' ')}</div>`
        );
      }
      if (bloc?.team?.length && !(comp?.completedDailies || []).some(d => d.key === 'bloc')) {
        activeLines.push(
          `<div style="margin-top:4px"><b style="color:var(--pcp-accent-amber)">方块今日 (${bloc.stepLabel || ''})</b>：` +
          `${bloc.team.slice(0, 6).map(m => ic ? ic.renderMonChipHtml(m, { size: 20 }) : '').join(' ')}</div>`
        );
      }
      if (raid?.fullTeam?.length) {
        activeLines.push(
          `<div style="margin-top:4px"><b>异色团战 (胜率 ${Math.round((raid.sim?.winRate || 0) * 100)}%)</b>：` +
          `${raid.fullTeam.slice(0, 6).map(m => ic ? ic.renderMonChipHtml(m, { size: 20 }) : '').join(' ')}</div>`
        );
      }

      const doneList = [
        ...(comp?.completedDailies || []).map(d => d.label),
        ...(comp?.completedModules || []).filter(m => m.key === 'megaStones').map(m => m.label)
      ];
      const doneHtml = doneList.length
        ? `<details class="pcp-done-toggle"><summary>✓ 已完成 (${doneList.length})：${doneList.join(' · ')}</summary></details>`
        : '';

      return (
        `<div class="pcp-slot-head">` +
        `<span class="pcp-slot-title">⚡ 今日活动与团战最优速览</span>` +
        `<span style="display:inline-flex;gap:5px;align-items:center">${mraidBadges}<button type="button" class="pcp-btn-ghost" data-card-act="open-guide">培养指南 ▸</button></span>` +
        `</div>` +
        (activeLines.length ? activeLines.join('') : `<div style="color:var(--pcp-text-secondary);margin-top:3px">今日核心日常已全部清完！</div>`) +
        doneHtml
      );
    }
  });

  // 9. Battle Tower Screen (`#screen-tower`): Single-Owner Next-Tier Lowest Candy Summary
  registerSlot('tower', {
    screenSelector: '#screen-tower.active',
    resolveAnchor(doc) {
      const host = doc.querySelector('#screen-tower #tower-root, #screen-tower');
      return host ? { anchor: host, position: 'prepend' } : null;
    },
    render() {
      const ic = ICON();
      const twPillar = (sharedState.guide?.pillars || []).find(p => p.key === 'tower');
      const plan = twPillar?.lowestCandyPlan;
      if (!twPillar) return `<div class="pcp-slot-head"><span class="pcp-slot-title">🗼 对战塔冲层方案同步中…</span></div>`;

      const stepsHtml = (plan?.steps || []).map(s =>
        ic ? ic.renderMonChipHtml({ id: s.id, shiny: s.shiny, level: s.toLevel, rank: s.rank, name: `${ic.nameOf(s.id)} Lv${s.fromLevel}→${s.toLevel}` }) : ''
      ).join(' ');

      return (
        `<div class="pcp-slot-head">` +
        `<span class="pcp-slot-title">🗼 对战塔最低糖耗冲第 ${twPillar.targetFloor} 层 <span style="font-weight:500;color:var(--pcp-text-muted)">(当前中位 ${twPillar.baselineFloor} 层 · 严守 >层数+10 后备规则)</span></span>` +
        `<span class="pcp-badge-em">${plan ? `仅需 ${Math.ceil(plan.totalXlEquivalent)} 颗XL当量` : '已达标'}</span>` +
        `</div>` +
        (stepsHtml ? `<div class="pcp-lineup-wrap">${stepsHtml}</div>` : '')
      );
    }
  });

  // 10. Team Picker Drawer (`#evt-pick.open`): ONE Single Recommendation Strip (NO duplicate auto-deploy buttons!)
  registerSlot('evt-picker', {
    screenSelector: '#evt-pick.open',
    resolveAnchor(doc) {
      const head = doc.querySelector('#evt-pick.open #evt-pick-head');
      return head ? { anchor: head, position: 'after' } : null;
    },
    render() {
      const ic = ICON();
      const candy = sharedState.candyToday?.team;
      const raid = sharedState.dailyRaid?.optimal?.fullTeam;
      const team = raid?.length ? raid : (candy || []);
      if (!team.length) return '';
      return (
        `<div class="pcp-slot-head">` +
        `<span class="pcp-slot-title">⚡ 推荐上阵参考（含主队与好友借出）</span>` +
        `</div>` +
        `<div class="pcp-lineup-wrap">${team.slice(0, 6).map(m => ic ? ic.renderMonChipHtml(m, { size: 20 }) : '').join('')}</div>`
      );
    }
  });

  // =========================================================================
  // RENDER & REFRESH ORCHESTRATION
  // =========================================================================

  let rafPending = false;

  function renderActiveSlots() {
    rafPending = false;
    const doc = root.document;
    if (!doc || doc.hidden) return;
    const snap = root.PCP_V4?.getSnapshot?.() || null;

    for (const [slotId, spec] of SLOT_REGISTRY.entries()) {
      if (!doc.querySelector(spec.screenSelector)) continue;
      const resolved = spec.resolveAnchor(doc, snap);
      if (!resolved?.anchor) continue;
      const el = ensureSlotMounted(slotId, resolved.anchor, resolved.position);
      const html = spec.render(snap, resolved);
      patchSlotHtml(slotId, el, html);
    }
  }

  function scheduleRender() {
    if (rafPending) return;
    rafPending = true;
    if (typeof root.requestAnimationFrame === 'function') {
      root.requestAnimationFrame(renderActiveSlots);
    } else {
      setTimeout(renderActiveSlots, 16);
    }
  }

  function refreshSlot(slotId) {
    const doc = root.document;
    const spec = SLOT_REGISTRY.get(slotId);
    if (!doc || !spec || !doc.querySelector(spec.screenSelector)) return;
    const snap = root.PCP_V4?.getSnapshot?.() || null;
    const resolved = spec.resolveAnchor(doc, snap);
    if (!resolved?.anchor) return;
    const el = ensureSlotMounted(slotId, resolved.anchor, resolved.position);
    patchSlotHtml(slotId, el, spec.render(snap, resolved));
  }

  if (typeof root.addEventListener === 'function' && !root.__pcpTowerExactHook) {
    root.__pcpTowerExactHook = true;
    root.addEventListener('pcp-tower-exact', () => {
      const snap = root.PCP_V4?.getSnapshot?.();
      if (snap && sharedState.guide) {
        sharedState.guide = root.PCP_IDLE_SCHEDULER?.hydrateGuideWithTower?.(sharedState.guide, snap) || sharedState.guide;
        root.PCP_HUD_INSTANCE?.updateModelFromData?.(snap, sharedState.guide);
        scheduleRender();
      }
    });
  }

  async function hydrateFromWorker(snap) {
    if (!snap || !root.PCP_V4?.requestCompute || !ACTIONS()) return;
    const A = ACTIONS().ACTIONS;

    // Check 0ms instant precomputed bundle first!
    const instant = root.PCP_IDLE_SCHEDULER?.readInstantBundle?.(snap);
    if (instant?.bundle) {
      if (instant.bundle.cultivationGuide) sharedState.guide = root.PCP_IDLE_SCHEDULER?.hydrateGuideWithTower?.(instant.bundle.cultivationGuide, snap) || instant.bundle.cultivationGuide;
      if (instant.bundle.forecast) sharedState.forecast = instant.bundle.forecast;
      if (instant.bundle.candyLight) sharedState.candyToday = instant.bundle.candyLight;
      if (instant.bundle.pokeblockToday) sharedState.blocToday = instant.bundle.pokeblockToday;
      if (instant.bundle.underground) sharedState.ug = instant.bundle.underground;
      if (instant.bundle.dailyRaid) sharedState.dailyRaid = instant.bundle.dailyRaid;
      root.PCP_HUD_INSTANCE?.updateModelFromData?.(snap, sharedState.guide);
      scheduleRender();
    }

    try {
      const [guideRes, forecastRes, candyRes, blocRes, ugRes, raidRes, tradeRes] = await Promise.all([
        root.PCP_V4.requestCompute(A.COMPUTE_CULTIVATION_GUIDE, { snap, mode: 'light' }).catch(() => null),
        root.PCP_V4.requestCompute(A.COMPUTE_FORECAST, { snap }).catch(() => null),
        root.PCP_V4.requestCompute(A.COMPUTE_CANDY_LIGHT, { snap, includeAverageSplit: true }).catch(() => null),
        root.PCP_V4.requestCompute(A.COMPUTE_BLOC_TODAY, { snap }).catch(() => null),
        root.PCP_V4.requestCompute(A.COMPUTE_UG_SOLVE, { snap }).catch(() => null),
        root.PCP_V4.requestCompute(A.COMPUTE_RAID_DAILY, { snap }).catch(() => null),
        root.PCP_V4.requestCompute(A.COMPUTE_NPC_TRADES, { snap }).catch(() => null)
      ]);

      if (guideRes?.result) sharedState.guide = root.PCP_IDLE_SCHEDULER?.hydrateGuideWithTower?.(guideRes.result, snap) || guideRes.result;
      if (forecastRes?.result) sharedState.forecast = forecastRes.result;
      if (candyRes?.result) sharedState.candyToday = candyRes.result;
      if (blocRes?.result) sharedState.blocToday = blocRes.result;
      if (ugRes?.result) sharedState.ug = ugRes.result;
      if (raidRes?.result) sharedState.dailyRaid = raidRes.result;
      if (tradeRes?.result) sharedState.npcTrades = tradeRes.result;

      root.PCP_HUD_INSTANCE?.updateModelFromData?.(snap, sharedState.guide);
      scheduleRender();
    } catch (_) {}
  }

  function initNativeCards() {
    const doc = root.document;
    if (!doc) return;

    doc.addEventListener('click', (ev) => {
      if (root.PCP_SLOT_TURBO?.handleSlotClick?.(ev)) return;

      const advPill = ev.target.closest?.('[data-pcp-slot="adventure-bag"]');
      if (advPill) {
        sharedState.advPopOpen = !sharedState.advPopOpen;
        refreshSlot('adventure-bag');
        return;
      }
      if (sharedState.advPopOpen) {
        sharedState.advPopOpen = false;
        refreshSlot('adventure-bag');
      }

      const cardAct = ev.target.closest?.('[data-card-act]')?.dataset?.cardAct;
      if (cardAct === 'open-guide') {
        root.PCP_SIDEBAR_NAV?.openHiTechTab?.('guide');
        return;
      }

      if (ev.target.closest?.('#tabs, #screen-map .mp-row, #screen-map .mp-go, #evt-pick')) {
        scheduleRender();
      }
    }, true);

    renderActiveSlots();
  }

  root.PCP_NATIVE_CARDS = Object.freeze({
    SLOT_REGISTRY,
    RIDDLE_CATALOG,
    registerSlot,
    parseMapStageAttr,
    renderActiveSlots,
    scheduleRender,
    refreshSlot,
    hydrateFromWorker,
    initNativeCards,
    getSharedState: () => sharedState
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);

;
/* --- MODULE: panel/panel-app.js --- */
/**
 * Poke'Catch Planner v4.0.0 — Unified Native-Grade Dark Hi-Tech Dashboard (`panel-app.js`)
 * Mounts seamlessly BOTH inside `#screen-hitech` (in-game 0ms view) AND `panel/panel.html` (standalone).
 *
 * 5 Crisp Top-Level Tabs (Single Segmented Bar ONLY — ZERO nested double sub-tabs!):
 *   1. `guide`    — 「培养指南」 (#1 Centerpiece View: Morning Overview + Candy Budget Allocator + 5 Concrete-Reward Pillars + 一宠多用 + 1-2 Mystery Candy Taste Snipes)
 *   2. `best`     — 「最优解」   (Underground w/ FriendLend fb, Pokéblock Red/Blue + 16 bosses + seeded order, Candy Factory Avg vs Today + Deep Verify, Daily Shiny Raid 2+4)
 *   3. `snipe`    — 「闪光狙击」 (Full-Auto vs Default mode + Now/+1h/+2h Weather Comparison Table + Offline Boss 5-10m Reroll)
 *   4. `forecast` — 「未来前瞻」 (Honest Daily Shiny Raids today+history, megaNext preview, 4-Week Battle Tower, 7-Day Weather/Rare Zones)
 *   5. `settings` — 「设置」     (Scale/Layout, Local 3-Snapshot Auto-Backup, 3-line What's New, Remote JSON Hot-Update status, 1-Click Self-Diagnostic Copy)
 */
(function (root) {
  'use strict';

  const LS_SNIPE_MODE = 'pcp_v4_snipe_mode';

  const TABS = Object.freeze([
    { id: 'guide', label: '📈 培养指南' },
    { id: 'best', label: '🏆 最优解' },
    { id: 'snipe', label: '✨ 闪光狙击' },
    { id: 'forecast', label: '🗓️ 未来前瞻' },
    { id: 'settings', label: '⚙️ 设置' }
  ]);

  let activeHost = null;
  let activeTab = 'guide';
  let snipeMode = loadSnipeMode();
  let state = {
    loading: false,
    deepRunning: false,
    deepLabel: '',
    toast: '',
    guide: null,
    ug: null,
    ugGrad: null,
    blocToday: null,
    blocGrad: null,
    candyToday: null,
    candyDeep: null,
    dailyRaid: null,
    snipePlan: null,
    forecast: null,
    vaultSnapshots: [],
    diagnosticText: ''
  };

  function loadSnipeMode() {
    try {
      const m = root.localStorage?.getItem(LS_SNIPE_MODE);
      return m === 'auto' ? 'auto' : 'default';
    } catch (_) {
      return 'default';
    }
  }

  function saveSnipeMode(mode) {
    snipeMode = mode === 'auto' ? 'auto' : 'default';
    try {
      root.localStorage?.setItem(LS_SNIPE_MODE, snipeMode);
    } catch (_) {}
  }

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function iconHtml(id, shiny = false, size = 26, name = '') {
    if (root.PCP_MON_ICON) {
      return root.PCP_MON_ICON.renderIconHtml(id, { shiny, size, name });
    }
    return `<span class="pcp-mon-ic" style="width:${size}px;height:${size}px">#${id}</span>`;
  }

  function chipHtml(mon, size = 22) {
    if (root.PCP_MON_ICON) {
      return root.PCP_MON_ICON.renderMonChipHtml(mon, { size });
    }
    return `<span class="pcp-mon-chip">#${mon?.id || mon?.i}</span>`;
  }

  function requestWorker(action, payload = {}) {
    if (root.PCP_V4?.requestCompute) {
      return root.PCP_V4.requestCompute(action, payload);
    }
    const ext = root.browser || root.chrome;
    const A = root.PCP_ACTIONS;
    if (ext?.runtime?.sendMessage && A) {
      const req = A.createRequest(action, payload);
      return new Promise((resolve, reject) => {
        ext.runtime.sendMessage(req, (res) => {
          if (ext.runtime.lastError) return reject(new Error(ext.runtime.lastError.message));
          if (!res?.ok) return reject(new Error(res?.error?.message || 'Worker error'));
          resolve(res);
        });
      });
    }
    return Promise.reject(new Error('Compute bridge unavailable'));
  }

  function readLiveSnap() {
    if (root.PCP_V4?.getSnapshot) return root.PCP_V4.getSnapshot();
    try {
      const raw = root.localStorage?.getItem('gachamon-save-v1');
      if (raw && root.PCP_SAVE_SLIM?.slimFromRaw) return root.PCP_SAVE_SLIM.slimFromRaw(raw);
    } catch (_) {}
    return null;
  }

  async function refreshAllData(force = false) {
    const snap = readLiveSnap();
    const A = root.PCP_ACTIONS?.ACTIONS;
    if (!A) return;

    // 0ms Instant Open from precomputed bundle or native-cards shared state!
    const shared = root.PCP_NATIVE_CARDS?.getSharedState?.();
    if (!force && shared) {
      if (shared.guide && !state.guide) state.guide = shared.guide;
      if (shared.forecast && !state.forecast) state.forecast = shared.forecast;
      if (shared.candyToday && !state.candyToday) state.candyToday = shared.candyToday;
      if (shared.blocToday && !state.blocToday) state.blocToday = shared.blocToday;
      if (shared.ug && !state.ug) state.ug = shared.ug;
      if (shared.dailyRaid && !state.dailyRaid) state.dailyRaid = shared.dailyRaid;
    }
    const instant = !force && snap ? root.PCP_IDLE_SCHEDULER?.readInstantBundle?.(snap) : null;
    if (instant?.bundle) {
      state.guide ||= (instant.bundle.cultivationGuide ? (root.PCP_IDLE_SCHEDULER?.hydrateGuideWithTower?.(instant.bundle.cultivationGuide, snap) || instant.bundle.cultivationGuide) : null);
      state.forecast ||= instant.bundle.forecast || null;
      state.candyToday ||= instant.bundle.candyLight || null;
      state.blocToday ||= instant.bundle.pokeblockToday || null;
      state.ug ||= instant.bundle.underground || null;
      state.dailyRaid ||= instant.bundle.dailyRaid || null;
    }

    if (root.PCP_LOCAL_VAULT?.listSnapshots) {
      state.vaultSnapshots = await root.PCP_LOCAL_VAULT.listSnapshots().catch(() => []);
    }

    render();

    if (!snap) return;
    state.loading = true;

    try {
      const [guideR, foreR, ugR, ugGradR, blocR, blocGradR, candyR, raidR, snipeR] = await Promise.all([
        requestWorker(A.COMPUTE_CULTIVATION_GUIDE, { snap, force }).catch(() => null),
        requestWorker(A.COMPUTE_FORECAST, { snap, force }).catch(() => null),
        requestWorker(A.COMPUTE_UG_SOLVE, { snap, force }).catch(() => null),
        requestWorker(A.COMPUTE_UG_SOLVE, { graduation: true, scope: 'obtainable' }).catch(() => null),
        requestWorker(A.COMPUTE_BLOC_TODAY, { snap, force }).catch(() => null),
        requestWorker(A.COMPUTE_BLOC_GRAD, { scope: 'obtainable' }).catch(() => null),
        requestWorker(A.COMPUTE_CANDY_LIGHT, { snap, includeAverageSplit: true, force }).catch(() => null),
        requestWorker(A.COMPUTE_RAID_DAILY, { snap, force }).catch(() => null),
        requestWorker(A.COMPUTE_SNIPE_PLAN, { snap, mode: snipeMode, force }).catch(() => null)
      ]);

      if (guideR?.result) state.guide = root.PCP_IDLE_SCHEDULER?.hydrateGuideWithTower?.(guideR.result, snap) || guideR.result;
      if (foreR?.result) state.forecast = foreR.result;
      if (ugR?.result) state.ug = ugR.result;
      if (ugGradR?.result) state.ugGrad = ugGradR.result;
      if (blocR?.result) state.blocToday = blocR.result;
      if (blocGradR?.result) state.blocGrad = blocGradR.result;
      if (candyR?.result) state.candyToday = candyR.result;
      if (raidR?.result) state.dailyRaid = raidR.result;
      if (snipeR?.result) state.snipePlan = snipeR.result;

      // Standalone Userscript fallback when extension background worker is absent
      if (!state.guide && root.PCP_STATS_CANDY?.calculateFloatingCandyLine) {
        const smart = root.PCP_STATS_CANDY.calculateFloatingCandyLine(snap, {});
        state.guide = {
          kind: 'cultivation_guide_local',
          excludedGraduatedCount: 0,
          morningOverview: {
            today: snap.today,
            candyTopicLabel: snap.candy?.run?.type || '油猴轻量模式',
            blocTopicLabel: '本地智能绿线已就绪',
            dailyShinyLabel: `好友可借 ${(snap.borrowedMons || []).filter(m => m.unlocked).length} 只`,
            topTonightPicks: []
          },
          budgetAllocator: {
            bag: smart.stock,
            reserveWarning: '当前为单文件油猴模式；安装 Chrome/Firefox 完整扩展可启用后台 v0.6.31 全量沙盒深算',
            recommendedCombo: []
          },
          pillars: [],
          mysteryCandySnipes: [],
          relayPrompt: { active: false, readyToSwapOut: [] },
          smartCandy: smart,
          completionRegistry: { completedModules: [], completedDailies: [] }
        };
      }
    } finally {
      state.loading = false;
      render();
    }
  }

  // =========================================================================
  // TAB 1: 「培养指南」 (#1 CENTERPIECE VIEW)
  // =========================================================================
  function renderGuideTab() {
    const g = state.guide;
    if (!g) {
      return `<div class="pcp-skeleton">正在读取只读存档并生成今日五维培养指南…</div>`;
    }

    const mo = g.morningOverview || {};
    const ba = g.budgetAllocator || {};
    const relay = g.relayPrompt;
    const comp = g.completionRegistry;

    const topTonightHtml = (mo.topTonightPicks || []).map(p =>
      `<div class="pcp-pillar-row">` +
      iconHtml(p.id, p.shiny, 28, p.name) +
      `<div class="pcp-mon-title"><div class="nm">${esc(p.name)} <span class="pcp-badge-em">${esc(p.pillarLabel || '')}</span>` +
      (p.crossModes?.length >= 2 ? `<span class="pcp-tag-multi">多用:${esc(p.crossModes.join('+'))}</span>` : '') +
      `</div><div class="lv">${esc(p.actionLabel)}</div></div>` +
      `<div class="pcp-gain-text">→ ${esc(p.concreteRewardText)}</div>` +
      `<span class="pcp-cost-pill">${esc(p.costText)}</span>` +
      `</div>`
    ).join('');

    const morningCard =
      `<section class="pcp-card is-hero">` +
      `<div class="pcp-card-hd">` +
      `<span class="pcp-card-title">🌅 今日早间总览与今晚冲刺首推 (${esc(mo.today || '')})</span>` +
      `<span class="pcp-badge-em">已自动剔除满配毕业 ${g.excludedGraduatedCount || 0} 只</span>` +
      `</div>` +
      `<div class="pcp-kv-strip" style="margin-bottom:8px">` +
      `<div class="pcp-kv-box"><div class="k">今日糖果工厂</div><div class="v">${esc(mo.candyTopicLabel || '水系')}</div></div>` +
      `<div class="pcp-kv-box"><div class="k">今日能量方块</div><div class="v">${esc(mo.blocTopicLabel || '红/蓝优先')}</div></div>` +
      `<div class="pcp-kv-box"><div class="k">异色团战与好友</div><div class="v">${esc(mo.dailyShinyLabel || '就绪')}</div></div>` +
      (mo.megaNextLabel ? `<div class="pcp-kv-box"><div class="k">下周超团预告</div><div class="v" style="color:var(--pcp-accent-amber)">${esc(mo.megaNextLabel)}</div></div>` : '') +
      `</div>` +
      (topTonightHtml || `<div class="pcp-card-sub">当前队伍核心培养已完成或等待糖果补充</div>`) +
      `</section>`;

    const relayHtml = relay?.active && relay.readyToSwapOut?.length
      ? `<section class="pcp-card" style="border-color:rgba(251,191,36,0.4)">` +
        `<div class="pcp-card-hd"><span class="pcp-card-title">🔔 挂机满级接力提醒</span><span class="pcp-badge-warn">避免经验空转</span></div>` +
        `<div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px">` +
        `<span>当前主队 <b>${esc(relay.readyToSwapOut[0].name)}</b> ${esc(relay.readyToSwapOut[0].reason)}</span>` +
        (relay.suggestedNextTrainee
          ? `<span>→ 建议立刻换上 #1 接力：${chipHtml(relay.suggestedNextTrainee)} <b style="color:var(--pcp-accent-emerald)">${esc(relay.suggestedNextTrainee.concreteRewardText)}</b></span>`
          : '') +
        `</div></section>`
      : '';

    const comboRows = (ba.recommendedCombo || []).map(c =>
      `<span class="pcp-mon-chip">` +
      iconHtml(c.id, c.shiny, 22, c.name) +
      `<b>${esc(c.name)}</b>` +
      `<span style="color:var(--pcp-accent-emerald)">${esc(c.actionLabel)}</span>` +
      `<span style="color:var(--pcp-accent-amber)">(${esc(c.costText)})</span>` +
      `</span>`
    ).join('');

    const budgetCard =
      `<section class="pcp-card">` +
      `<div class="pcp-card-hd">` +
      `<span class="pcp-card-title">🍬 手头糖果预算最优分配</span>` +
      `<span class="pcp-card-sub">背包: 神奇糖×${ba.bag?.rare || 0} · 经验大×${ba.bag?.big || 0} · XL×${ba.bag?.xl || 0} · M×${ba.bag?.m || 0}</span>` +
      `</div>` +
      `<div style="font-size:11.5px;color:var(--pcp-accent-amber);margin-bottom:6px">⚠️ ${esc(ba.reserveWarning || '')}</div>` +
      (comboRows
        ? `<div class="pcp-lineup-wrap">${comboRows}</div>`
        : `<div class="pcp-card-sub">当前可支配经验糖不足单只跨档，建议今晚先收糖厂与地下日常</div>`) +
      `</section>`;

    const pillarsHtml = (g.pillars || []).map((p) => {
      const rows = (p.rows || []).map((r) => {
        const bottleClass = r.bottleneck === '缺升阶' ? 'pcp-tag-bottle is-rank' : 'pcp-tag-bottle';
        return (
          `<div class="pcp-pillar-row">` +
          iconHtml(r.id, r.shiny, 28, r.name) +
          `<div class="pcp-mon-title">` +
          `<div class="nm">${esc(r.name)} <span class="${bottleClass}">${esc(r.bottleneck || '缺经验')}</span>` +
          (r.crossModeBadge ? `<span class="pcp-tag-multi">${esc(r.crossModeBadge)}</span>` : '') +
          `</div>` +
          `<div class="lv">Lv.${r.level}·${r.rank}阶 → ${esc(r.actionLabel)}</div>` +
          `</div>` +
          `<div class="pcp-gain-text">${esc(r.concreteRewardText)}</div>` +
          `<span class="pcp-cost-pill">${esc(r.costText)}</span>` +
          `</div>`
        );
      }).join('');

      const sweepNote = p.oneTeamAllTiers
        ? `<div style="margin-top:6px;font-size:11px;color:var(--pcp-accent-blue)">✦ 6档传说/超级团战一队通吃校验：` +
          p.oneTeamAllTiers.tiers.map(t => `${t.label} ${t.winPct}%`).join(' · ') + `</div>`
        : '';

      return (
        `<section class="pcp-card">` +
        `<div class="pcp-card-hd">` +
        `<span class="pcp-card-title">${esc(p.title)}</span>` +
        `<span class="pcp-card-sub">${esc(p.subtitle)}</span>` +
        `</div>` +
        (rows || `<div class="pcp-card-sub">本模式主力均已满配毕业（已自动隐藏）</div>`) +
        sweepNote +
        `</section>`
      );
    }).join('');

    const snipes = g.mysteryCandySnipes || [];
    const snipeCard =
      `<section class="pcp-card">` +
      `<div class="pcp-card-hd">` +
      `<span class="pcp-card-title">🎲 1–2 颗神秘糖果狙击红/蓝口味名单</span>` +
      `<span class="pcp-card-sub">基于 fixedRoll("taste", uid:td) 精确推演</span>` +
      `</div>` +
      (snipes.length
        ? `<div class="pcp-lineup-wrap">` +
          snipes.map(s =>
            `<span class="pcp-mon-chip">` +
            iconHtml(s.id, s.shiny, 22, s.name) +
            `<b>${esc(s.name)}</b>` +
            `<span style="color:${s.targetColor === 'red' ? '#f87171' : '#38bdf8'};font-weight:700">${esc(s.label)}</span>` +
            `</span>`
          ).join('') +
          `</div>`
        : `<div class="pcp-card-sub">当前高种族主力暂无需1-2颗神秘糖洗红/蓝口味的目标</div>`) +
      `</section>`;

    const completedItems = [
      ...(comp?.completedModules || []).map(m => `${m.label}(${m.current}/${m.total})`),
      ...(comp?.completedDailies || []).map(d => d.label)
    ];
    const doneFooter = completedItems.length
      ? `<details class="pcp-done-toggle"><summary>✓ 已完成 (${completedItems.length}) · 点击展开已毕业/已清日常</summary>` +
        `<div style="padding:6px 4px;color:var(--pcp-text-secondary)">${esc(completedItems.join(' · '))}</div></details>`
      : '';

    return (
      `<div class="pcp-stack">` +
      morningCard +
      relayHtml +
      budgetCard +
      `<div class="pcp-grid-2">${pillarsHtml}</div>` +
      snipeCard +
      doneFooter +
      `</div>`
    );
  }

  // =========================================================================
  // TAB 2: 「最优解」 (Underground, Pokéblock, Candy Factory, Daily Shiny Raid)
  // =========================================================================
  function renderBestTab() {
    const ug = state.ug;
    const blocToday = state.blocToday?.solution;
    const blocGrad = state.blocGrad;
    const candy = state.candyDeep || state.candyToday;
    const avgSplit = state.candyToday?.averageBestSplit;
    const raid = state.dailyRaid;

    // 1. Underground Card (with FriendLend +fb%)
    const ugScheduleHtml = (ug?.schedule || ug?.optimal?.trips || ug?.trips || []).slice(0, 4).map((slot, idx) =>
      `<div style="padding:5px 0;border-bottom:1px solid var(--pcp-line-hair)">` +
      `<div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:3px">` +
      `<b>第 ${idx + 1} 队 · ${esc(slot.biomeZh || slot.biome || '地下')} (预计 ${Math.round(slot.expectedFloor || slot.floor || 0)} 层)</b>` +
      (slot.fb > 0 ? `<span class="pcp-badge-em">好友掉落 +${Math.round(slot.fb * 100)}%</span>` : `<span class="pcp-card-sub">自有阵容</span>`) +
      `</div>` +
      `<div class="pcp-lineup-wrap">${(slot.team || []).map(m => chipHtml(m, 22)).join('')}</div>` +
      `</div>`
    ).join('');

    const ugCard =
      `<section class="pcp-card">` +
      `<div class="pcp-card-hd"><span class="pcp-card-title">⛏️ 地下通道全局最优排队</span><span class="pcp-badge-em">计入好友借出与掉落加成</span></div>` +
      (ugScheduleHtml || `<div class="pcp-skeleton">正在求解地下最优三元组…</div>`) +
      `</section>`;

    // 2. Candy Factory Card (Avg vs Today Split + Active Party Included + Deep Verify)
    const candyCard =
      `<section class="pcp-card">` +
      `<div class="pcp-card-hd">` +
      `<span class="pcp-card-title">🍬 糖果工厂 · 今日最优 vs 平均最优</span>` +
      `<button type="button" class="pcp-btn-ghost" data-panel-act="candy-deep">${state.deepRunning ? esc(state.deepLabel || '校验中…') : '深度校验 (32趟)'}</button>` +
      `</div>` +
      (candy?.team?.length
        ? `<div><div style="font-size:11.5px;font-weight:700;color:var(--pcp-accent-emerald)">今日最优解 [${esc(candy.typeZh)}]：预计 ${candy.avgFloor} 层 → 神奇糖×${candy.rewards?.['rare-candy'] || 0} · 经验大×${candy.rewards?.['exp-candy-big'] || 0} · XL×${candy.rewards?.['exp-candy-xl'] || 0}（已含主队 ${candy.includedPartyMons?.length || 0} 只，绝不丢弃已有闪光）</div>` +
          `<div class="pcp-lineup-wrap">${candy.team.map(m => chipHtml(m, 22)).join('')}</div></div>` +
          (avgSplit?.team?.length
            ? `<div style="margin-top:8px;padding-top:6px;border-top:1px solid var(--pcp-line-hair)">` +
              `<div style="font-size:11.5px;font-weight:700;color:var(--pcp-accent-blue)">长期平均最优解（多日均值 ${avgSplit.avgFloor} 层）：</div>` +
              `<div class="pcp-lineup-wrap">${avgSplit.team.map(m => chipHtml(m, 20)).join('')}</div></div>`
            : '')
        : `<div class="pcp-skeleton">正在计算糖果工厂阵容…</div>`) +
      `</section>`;

    // 3. Pokéblock Card (Red & Blue prioritized + Today seeded order + 16 fixed bosses)
    const boss16Rows = (blocGrad?.bosses || []).slice(0, 16).map(b =>
      `<tr>` +
      `<td>${iconHtml(b.bossId, false, 22)} <b>${esc(root.PCP_MON_ICON?.nameOf(b.bossId) || '#' + b.bossId)}</b></td>` +
      `<td><span style="color:var(--pcp-accent-emerald)">${b.bestTeam?.stepLabel || ''}</span></td>` +
      `<td><div class="pcp-lineup-wrap">${(b.bestTeam?.ids || []).slice(0, 5).map(id => iconHtml(id, true, 20)).join('')}</div></td>` +
      `</tr>`
    ).join('');

    const blocCard =
      `<section class="pcp-card">` +
      `<div class="pcp-card-hd"><span class="pcp-card-title">🟥🟦 能量方块 · 红蓝优先与16首领种子排位</span><span class="pcp-badge-em">cardStats满战力隔离</span></div>` +
      (blocToday?.team?.length
        ? `<div style="margin-bottom:7px"><div style="font-size:11.5px;font-weight:700;color:var(--pcp-accent-amber)">今日种子最优顺位 (${esc(blocToday.stepLabel || '')} · 预计方块+${blocToday.got || 0} 神秘糖+${blocToday.rb || 0})：</div>` +
          `<div class="pcp-lineup-wrap">${blocToday.team.map(m => chipHtml(m, 20)).join('')}</div></div>`
        : '') +
      (blocGrad?.redBest
        ? `<div style="font-size:11.5px;margin-bottom:4px"><b style="color:#f87171">红色方块通用毕业10人</b>：${blocGrad.redBest.ids.map(id => iconHtml(id, true, 20)).join(' ')}</div>` +
          `<div style="font-size:11.5px;margin-bottom:6px"><b style="color:#38bdf8">蓝色方块通用毕业10人</b>：${blocGrad.blueBest.ids.map(id => iconHtml(id, true, 20)).join(' ')}</div>`
        : '') +
      (boss16Rows
        ? `<details class="pcp-done-toggle"><summary>查看全部 16 只固定首领毕业表 ▾</summary>` +
          `<table class="pcp-table" style="margin-top:6px"><thead><tr><th>首领</th><th>可达阶段</th><th>核心前5主力</th></tr></thead><tbody>${boss16Rows}</tbody></table></details>`
        : '') +
      `</section>`;

    // 4. Daily Shiny Raid Card (2 Own + up to 4 Lent Friend Mons + Own-Only Fallback)
    const raidOpt = raid?.optimal;
    const raidOwnFallback = raid?.ownOnlyFallback;
    const raidCard =
      `<section class="pcp-card">` +
      `<div class="pcp-card-hd"><span class="pcp-card-title">🌟 每日异色团体战 (2自选 + 最多4好友借用)</span>` +
      `<span class="pcp-badge-em">${raid?.usedFriendLend ? `已借用好友 ${raidOpt?.counts?.borrowed || 0} 只` : '自有+NPC保底'}</span></div>` +
      (raidOpt?.fullTeam?.length
        ? `<div style="font-size:11.5px;font-weight:700;color:var(--pcp-accent-emerald)">最优阵容胜率 ${Math.round((raidOpt.sim?.winRate || 0) * 100)}%（限1神兽1Mega）：</div>` +
          `<div class="pcp-lineup-wrap">${raidOpt.fullTeam.map(m => chipHtml(m, 22)).join('')}</div>` +
          (raid?.usedFriendLend && raidOwnFallback
            ? `<div style="margin-top:6px;font-size:11px;color:var(--pcp-text-muted)">无好友借用保底对照：胜率 ${Math.round((raidOwnFallback.sim?.winRate || 0) * 100)}%</div>`
            : '')
        : `<div class="pcp-skeleton">正在计算异色团战配队…</div>`) +
      `</section>`;

    return `<div class="pcp-grid-2">${candyCard}${raidCard}${ugCard}${blocCard}</div>`;
  }

  // =========================================================================
  // TAB 3: 「闪光狙击」 (2-Mode Toggle + Now/+1h/+2h Weather Table + Offline Boss Reroll)
  // =========================================================================
  function renderSnipeTab() {
    const sp = state.snipePlan;
    const wxComp = state.forecast?.wildWeatherComparison || [];
    const bossReroll = state.forecast?.offlineBossReroll;

    const modeCard =
      `<section class="pcp-card is-hero">` +
      `<div class="pcp-card-hd">` +
      `<span class="pcp-card-title">🎯 野生闪光狙击模式控制</span>` +
      `<span class="pcp-seg-bar">` +
      `<button type="button" class="pcp-seg-btn${snipeMode === 'default' ? ' active' : ''}" data-panel-act="snipe-mode" data-mode="default">默认模式（遵循手动预约）</button>` +
      `<button type="button" class="pcp-seg-btn${snipeMode === 'auto' ? ' active' : ''}" data-panel-act="snipe-mode" data-mode="auto">全自动模式（到点高于预约）</button>` +
      `</span>` +
      `</div>` +
      `<div style="font-size:12px;color:var(--pcp-accent-emerald);font-weight:600">${esc(sp?.activeDirective?.priorityRule || '已启用独立形态去重（洛托姆/南瓜精/结草儿/未知图腾绝不误判已拥有）')}</div>` +
      (sp?.nextWindow?.optimalTarget
        ? `<div style="margin-top:6px;display:flex;align-items:center;gap:8px;flex-wrap:wrap">` +
          `<span>下一未拥有闪光窗口：第 <b>#${sp.nextWindow.n}</b> 场（还剩 <b>${sp.nextWindow.battlesLeft}</b> 场 · 约 ${Math.ceil(sp.nextWindow.etaSeconds / 60)} 分钟）</span>` +
          chipHtml({ id: sp.nextWindow.optimalTarget.id, shiny: true, name: `${sp.nextWindow.optimalTarget.name} @ ${sp.nextWindow.optimalTarget.route}` }) +
          `</div>`
        : `<div class="pcp-card-sub" style="margin-top:4px">正在扫描后续野生闪光种子窗口…</div>`) +
      `</section>`;

    const wxRows = wxComp.map(w =>
      `<tr>` +
      `<td><b>${esc(w.label)}</b> (${esc(w.phaseZh)})</td>` +
      `<td><span class="pcp-badge-rng">${esc(w.weatherZh)}</span></td>` +
      `<td>${w.topTarget ? `${iconHtml(w.topTarget.id, true, 22, w.topTarget.name)} <b>${esc(w.topTarget.name)}</b> <span style="color:var(--pcp-text-muted)">(${esc(w.topTarget.route)})</span>` : '常规池'}</td>` +
      `<td>${esc(w.specialZones.map(z => `${z.label}:${z.weatherZh}`).join(' · ') || '全图晴朗')}</td>` +
      `</tr>`
    ).join('');

    const wxCard =
      `<section class="pcp-card">` +
      `<div class="pcp-card-hd"><span class="pcp-card-title">🌦️ 现在 / +1小时 / +2小时 天气与锁闪对比表</span></div>` +
      `<table class="pcp-table"><thead><tr><th>时间窗</th><th>主天气</th><th>最优未拥有闪光目标</th><th>特殊天气开放路线</th></tr></thead>` +
      `<tbody>${wxRows || '<tr><td colspan="4">加载中…</td></tr>'}</tbody></table>` +
      `</section>`;

    const rec = bossReroll?.recommended;
    const rerollCard =
      `<section class="pcp-card">` +
      `<div class="pcp-card-hd"><span class="pcp-card-title">⏱️ 离线首领闪光换位改命（5–10分钟甜点窗）</span><span class="pcp-badge-warn">短时离线复核</span></div>` +
      (rec
        ? `<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px">` +
          `<div>${iconHtml(rec.bossId, true, 26, rec.bossName)} <b>${esc(rec.bossName)}</b> · 方案：<span style="color:var(--pcp-accent-emerald);font-weight:700">${esc(rec.swapAction)}</span></div>` +
          `<span class="pcp-cost-pill">预计 ${rec.etaMinutes} 分钟后出闪 (${rec.loopsNeeded}轮)</span>` +
          `</div>`
        : `<div class="pcp-card-sub">当前首领暂无30分钟内换位闪光窗，建议继续挂常规路线</div>`) +
      `</section>`;

    return `<div class="pcp-stack">${modeCard}${wxCard}${rerollCard}</div>`;
  }

  // =========================================================================
  // TAB 4: 「未来前瞻」 (Honest Daily Raids, megaNext, 4-Week Tower, 7-Day Weather)
  // =========================================================================
  function renderForecastTab() {
    const f = state.forecast;
    if (!f) return `<div class="pcp-skeleton">正在计算确定性多周排期…</div>`;

    const mn = f.megaNext;
    const megaNextCard = mn
      ? `<section class="pcp-card is-hero">` +
        `<div class="pcp-card-hd"><span class="pcp-card-title">🔥 下周超级团体战预告 (megaNext)</span><span class="pcp-badge-warn">${esc(mn.week)}</span></div>` +
        `<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">` +
        iconHtml(mn.foe, true, 34, mn.zh) +
        `<div><div style="font-weight:700;font-size:13px">${esc(mn.zh)} · ${esc(mn.zone)}</div>` +
        `<div style="color:var(--pcp-accent-emerald);font-size:11.5px">${esc(mn.reserveRareCandyAdvice)}</div></div>` +
        `</div></section>`
      : '';

    const towerRows = (f.battleTower4Weeks || []).map(w =>
      `<tr>` +
      `<td><b>${esc(w.label)}</b> <span style="color:var(--pcp-text-muted)">(${esc(w.weekKey)})</span></td>` +
      `<td>${esc(w.brainName)}</td>` +
      `<td>${esc(w.openingThemes.slice(0, 3).map(b => `${b.floors}:${b.typesZh}`).join(' ｜ '))}</td>` +
      `<td style="color:var(--pcp-accent-emerald)">80层540BP+闪光蛋</td>` +
      `</tr>`
    ).join('');

    const towerCard =
      `<section class="pcp-card">` +
      `<div class="pcp-card-hd"><span class="pcp-card-title">🗼 对战塔未来 4 周主题与头脑排期</span><span class="pcp-badge-em">100% 确定性周种子</span></div>` +
      `<table class="pcp-table"><thead><tr><th>周次</th><th>开拓头脑</th><th>前30层双属性主题</th><th>核心里程碑</th></tr></thead><tbody>${towerRows}</tbody></table>` +
      `</section>`;

    const raidDays = f.dailyShinyRaids?.history || [];
    const raidHistHtml = raidDays.slice(0, 4).map(d =>
      `<div style="padding:4px 0;border-bottom:1px solid var(--pcp-line-hair);display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px">` +
      `<b>${esc(d.date)}${d.isToday ? ' (今日)' : ''}</b>` +
      `<div class="pcp-lineup-wrap">${d.regions.map(r => chipHtml({ id: r.bossId, shiny: true, name: `${r.region}:${r.name}` }, 20)).join('')}</div>` +
      `</div>`
    ).join('');

    const honestRaidCard =
      `<section class="pcp-card">` +
      `<div class="pcp-card-hd"><span class="pcp-card-title">🌟 每日异色团体战（今日与历史实录）</span><span class="pcp-card-sub">严格诚实：服务端每日发布，零伪造未来排期</span></div>` +
      (raidHistHtml || `<div class="pcp-card-sub">等待同步今日服务端团战列表</div>`) +
      `<div style="margin-top:6px;font-size:11px;color:var(--pcp-text-muted)">注：${esc(f.friendGiftsPolicy)}</div>` +
      `</section>`;

    const wx7Rows = (f.weather7Days || []).map(d =>
      `<tr><td><b>${esc(d.label)}</b> (${esc(d.date)})</td>` +
      `<td>${esc(d.highlights.map(h => `${h.zone} [${h.weatherZh} ${h.firstWindowUtc}]`).join(' · ') || '常规轮换')}</td></tr>`
    ).join('');

    const wx7Card =
      `<section class="pcp-card">` +
      `<div class="pcp-card-hd"><span class="pcp-card-title">☀️ 未来 7 天稀有路线特殊天气时间窗</span></div>` +
      `<table class="pcp-table"><thead><tr><th>日期</th><th>特殊天气开放节点</th></tr></thead><tbody>${wx7Rows}</tbody></table>` +
      `</section>`;

    return `<div class="pcp-stack">${megaNextCard}${towerCard}<div class="pcp-grid-2">${honestRaidCard}${wx7Card}</div></div>`;
  }

  // =========================================================================
  // TAB 5: 「设置」 (Local 3-Snapshot Backup, Remote JSON Status, What's New, Self-Diagnostic)
  // =========================================================================
  function renderSettingsTab() {
    const hudPrefs = root.PCP_HUD_INSTANCE?.getPrefs?.() || { scalePct: 100, layout: 'auto', hidden: false };
    const remoteStatus = root.PCP_REMOTE_CONFIG?.getStatus?.() || { source: 'local_fallback', overridesApplied: 0 };

    const snapsHtml = state.vaultSnapshots.length
      ? state.vaultSnapshots.map(s =>
          `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid var(--pcp-line-hair)">` +
          `<div><b>槽位 #${s.slot}</b> · ${esc(s.trainerName)} (${new Date(s.capturedAt).toLocaleString()}) ` +
          `<span style="color:var(--pcp-text-secondary)">精灵 ${s.monCount} · 异色 ${s.shinyCount} · SHA256:${esc(String(s.digest).slice(0, 10))}</span></div>` +
          `<button type="button" class="pcp-btn-ghost" data-panel-act="vault-copy" data-slot="${s.slot}">复制校验JSON</button>` +
          `</div>`
        ).join('')
      : `<div class="pcp-card-sub">尚未生成快照，点击右上方「立即本地备份」即可保存</div>`;

    return (
      `<div class="pcp-grid-2">` +
      `<section class="pcp-card">` +
      `<div class="pcp-card-hd"><span class="pcp-card-title">🛡️ 本地 3 槽自动存档备份（纯本地零上传）</span>` +
      `<button type="button" class="pcp-btn-primary" data-panel-act="vault-capture">立即本地备份</button></div>` +
      `<div class="pcp-card-sub" style="margin-bottom:6px">严格只读：仅读取 gachamon-save-v1 存入本机 IndexedDB，绝不改写游戏存档、绝不外传。</div>` +
      snapsHtml +
      `</section>` +

      `<section class="pcp-card">` +
      `<div class="pcp-card-hd"><span class="pcp-card-title">🖥️ 界面显示与悬浮条控制</span><span class="pcp-badge-em">v4.0.0</span></div>` +
      `<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:8px">` +
      `<button type="button" class="pcp-btn-ghost" data-panel-act="hud-toggle">${hudPrefs.hidden ? '显示悬浮条' : '隐藏悬浮条'}</button>` +
      `<button type="button" class="pcp-btn-ghost" data-panel-act="scale-down">缩放 −</button>` +
      `<span><b>${hudPrefs.scalePct}%</b></span>` +
      `<button type="button" class="pcp-btn-ghost" data-panel-act="scale-up">缩放 +</button>` +
      `<button type="button" class="pcp-btn-ghost" data-panel-act="layout-cycle">布局: ${esc(hudPrefs.layout)}</button>` +
      `</div>` +
      `<div style="padding-top:6px;border-top:1px solid var(--pcp-line-hair);font-size:11.5px;color:var(--pcp-text-secondary)">` +
      `<div><b>✦ v4.0.0 三行更新摘要：</b></div>` +
      `<div>1. 新增「培养指南」五维具体奖励差值、手头糖果预算分配与满级接力。</div>` +
      `<div>2. 地下与异色团战完整计入好友借出加成，老虎机跨档预测+极速停轮提速75%。</div>` +
      `<div>3. 单一所有权零跳动原生深色卡片，彻底根治活动页跳动与 Firefox 时钟锁死。</div>` +
      `</div>` +
      `</section>` +

      `<section class="pcp-card">` +
      `<div class="pcp-card-hd"><span class="pcp-card-title">☁️ 轻量远程 JSON 数据热更新（MV3 安全合规）</span>` +
      `<button type="button" class="pcp-btn-ghost" data-panel-act="remote-refresh">检查数据配置</button></div>` +
      `<div style="font-size:11.5px">当前数据源：<span class="pcp-badge-rng">${esc(remoteStatus.source)}</span> · 覆盖条目：${remoteStatus.overridesApplied || 0}（绝不加载或执行任何远程 JS）</div>` +
      `</section>` +

      `<section class="pcp-card">` +
      `<div class="pcp-card-hd"><span class="pcp-card-title">🩺 核心引擎与存档兼容性一键自检</span>` +
      `<button type="button" class="pcp-btn-primary" data-panel-act="self-diag">一键自检并复制诊断</button></div>` +
      `<div class="pcp-card-sub">一键校验 engine-core v0.6.31 电系麻痹免疫、对战塔 >+10 后备、重复捕获 1.5 次方经验与好友借出字段。</div>` +
      (state.diagnosticText ? `<pre style="margin-top:6px;padding:6px;background:#10141d;border-radius:6px;font-size:10.5px;overflow:auto">${esc(state.diagnosticText)}</pre>` : '') +
      `</section>` +
      `</div>`
    );
  }

  function render() {
    if (!activeHost) return;
    const navBtns = TABS.map(t =>
      `<button type="button" class="pcp-seg-btn${activeTab === t.id ? ' active' : ''}" data-panel-tab="${t.id}">${t.label}</button>`
    ).join('');

    let bodyHtml = '';
    if (activeTab === 'guide') bodyHtml = renderGuideTab();
    else if (activeTab === 'best') bodyHtml = renderBestTab();
    else if (activeTab === 'snipe') bodyHtml = renderSnipeTab();
    else if (activeTab === 'forecast') bodyHtml = renderForecastTab();
    else bodyHtml = renderSettingsTab();

    activeHost.innerHTML =
      `<div class="pcp-app-shell">` +
      `<header class="pcp-topbar">` +
      `<nav class="pcp-seg-bar" aria-label="高科技主导航">${navBtns}</nav>` +
      `<div style="display:inline-flex;align-items:center;gap:6px">` +
      (state.toast ? `<span class="pcp-badge-em">${esc(state.toast)}</span>` : '') +
      `<button type="button" class="pcp-btn-ghost" data-panel-act="refresh">${state.loading ? '计算中…' : '↻ 刷新'}</button>` +
      `</div>` +
      `</header>` +
      bodyHtml +
      `</div>`;
  }

  async function handlePanelClick(ev) {
    const tabBtn = ev.target.closest?.('[data-panel-tab]');
    if (tabBtn) {
      ev.preventDefault();
      activeTab = tabBtn.dataset.panelTab;
      render();
      return;
    }

    const actBtn = ev.target.closest?.('[data-panel-act]');
    if (!actBtn) return;
    ev.preventDefault();
    const act = actBtn.dataset.panelAct;
    const A = root.PCP_ACTIONS?.ACTIONS;

    if (act === 'refresh') {
      state.toast = '';
      await refreshAllData(true);
    } else if (act === 'snipe-mode') {
      saveSnipeMode(actBtn.dataset.mode);
      const snap = readLiveSnap();
      if (snap && A) {
        const r = await requestWorker(A.COMPUTE_SNIPE_PLAN, { snap, mode: snipeMode, force: true }).catch(() => null);
        if (r?.result) state.snipePlan = r.result;
      }
      render();
    } else if (act === 'candy-deep') {
      const snap = readLiveSnap();
      if (!snap || !A || state.deepRunning) return;
      state.deepRunning = true;
      state.deepLabel = '深度校验中…';
      render();
      try {
        const r = await requestWorker(A.COMPUTE_CANDY_DEEP, { snap, trials: 32, force: true });
        if (r?.result) {
          state.candyDeep = r.result;
          state.toast = `深度校验完成：均值 ${r.result.avgFloor} 层`;
        }
      } catch (e) {
        state.toast = '校验失败';
      } finally {
        state.deepRunning = false;
        render();
      }
    } else if (act === 'vault-capture') {
      const raw = root.PCP_V4?.readRawGameSave?.() || root.localStorage?.getItem('gachamon-save-v1');
      if (raw && root.PCP_LOCAL_VAULT) {
        const res = await root.PCP_LOCAL_VAULT.maybeCaptureSnapshot(raw, { force: true }).catch(() => null);
        state.vaultSnapshots = res?.snapshots || (await root.PCP_LOCAL_VAULT.listSnapshots());
        state.toast = res?.captured ? '已保存最新本地快照' : '当前存档与最新快照一致';
        render();
      }
    } else if (act === 'vault-copy') {
      if (root.PCP_LOCAL_VAULT) {
        try {
          const exp = await root.PCP_LOCAL_VAULT.exportVerifiedSnapshot(null, +actBtn.dataset.slot || 1);
          await root.navigator?.clipboard?.writeText?.(exp.raw);
          state.toast = `槽位 #${exp.slot} 校验通过并已复制到剪贴板`;
        } catch (err) {
          state.toast = String(err?.message || err);
        }
        render();
      }
    } else if (act === 'remote-refresh') {
      if (root.PCP_REMOTE_CONFIG) {
        const r = await root.PCP_REMOTE_CONFIG.refreshRemoteConfig({ force: true });
        if (r.data && root.document) root.PCP_REMOTE_CONFIG.applyThemeTokensToDocument(root.document, r.data);
        state.toast = `数据源状态: ${r.status.source}`;
        render();
      }
    } else if (act === 'self-diag') {
      const snap = readLiveSnap();
      if (A) {
        const r = await requestWorker(A.SELF_DIAGNOSTIC, { snap }).catch(err => ({ result: { ok: false, error: String(err) } }));
        state.diagnosticText = JSON.stringify(r?.result || {}, null, 2);
        try { await root.navigator?.clipboard?.writeText?.(state.diagnosticText); } catch (_) {}
        state.toast = '自检报告已生成并复制';
        render();
      }
    } else if (act === 'hud-toggle') {
      const cur = !!root.PCP_HUD_INSTANCE?.isHidden?.();
      root.PCP_HUD_INSTANCE?.setHidden?.(!cur);
      render();
    } else if (act === 'scale-down') {
      const p = root.PCP_HUD_INSTANCE?.getPrefs?.()?.scalePct || 100;
      root.PCP_HUD_INSTANCE?.setScale?.(p - 5);
      render();
    } else if (act === 'scale-up') {
      const p = root.PCP_HUD_INSTANCE?.getPrefs?.()?.scalePct || 100;
      root.PCP_HUD_INSTANCE?.setScale?.(p + 5);
      render();
    } else if (act === 'layout-cycle') {
      const cur = root.PCP_HUD_INSTANCE?.getPrefs?.()?.layout || 'auto';
      const order = ['auto', 'tablet', 'phone'];
      root.PCP_HUD_INSTANCE?.setLayout?.(order[(order.indexOf(cur) + 1) % order.length]);
      render();
    }
  }

  function mountInto(hostEl, initialTab = 'guide') {
    if (!hostEl) return;
    activeHost = hostEl;
    if (TABS.some(t => t.id === initialTab)) activeTab = initialTab;
    if (!hostEl.dataset.pcpPanelBound) {
      hostEl.dataset.pcpPanelBound = '1';
      hostEl.addEventListener('click', handlePanelClick);
    }
    refreshAllData(false);
  }

  // Auto-mount when opened directly as standalone `panel/panel.html`
  if (root.document?.getElementById('pcp-panel-root')) {
    mountInto(root.document.getElementById('pcp-panel-root'), 'guide');
  }

  root.PCP_PANEL_V4 = Object.freeze({
    version: '4.0.0',
    TABS,
    mountInto,
    refreshAllData,
    render
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);

;
/* --- MODULE: panel/legacy-app.js --- */
/**
 * Poke'Catch Planner v4.0.0 — Persistent Classic Workbench (`legacy-app.js`)
 * Provides classic multi-table reference & box/graduation explorer inside `legacy.html`
 * or inline floating container without EVER auto-closing when the player switches game screens!
 */
(function (root) {
  'use strict';

  let hostEl = null;
  let tab = 'dex';
  let dataCache = { blocGrad: null, candyAvg: null, ugGrad: null, species: null };

  const LEGACY_TABS = [
    { id: 'dex', label: '图鉴与盒子缺口' },
    { id: 'bloc16', label: '16首领方块全表' },
    { id: 'candy18', label: '18属性糖厂毕业' },
    { id: 'ug6', label: '地下6地貌毕业' }
  ];

  function requestWorker(action, payload = {}) {
    const ext = root.browser || root.chrome;
    const A = root.PCP_ACTIONS;
    if (root.PCP_V4?.requestCompute) return root.PCP_V4.requestCompute(action, payload);
    if (ext?.runtime?.sendMessage && A) {
      const req = A.createRequest(action, payload);
      return new Promise((resolve) => {
        ext.runtime.sendMessage(req, res => resolve(res || null));
      });
    }
    return Promise.resolve(null);
  }

  async function ensureLoaded() {
    const A = root.PCP_ACTIONS?.ACTIONS;
    if (!dataCache.species) {
      try {
        const url = root.chrome?.runtime?.getURL ? root.chrome.runtime.getURL('data/species.json') : '../data/species.json';
        const r = await fetch(url);
        if (r.ok) {
          dataCache.species = await r.json();
          root.PCP_MON_ICON?.setSpeciesMap?.(dataCache.species?.sp);
        }
      } catch (_) {}
    }
    if (A && !dataCache.blocGrad) {
      const [b, c, u] = await Promise.all([
        requestWorker(A.COMPUTE_BLOC_GRAD, { scope: 'obtainable' }),
        requestWorker(A.COMPUTE_CANDY_AVG, { maxDex: 721, scope: 'obtainable' }),
        requestWorker(A.COMPUTE_UG_SOLVE, { graduation: true, scope: 'obtainable' })
      ]);
      dataCache.blocGrad = b?.result || null;
      dataCache.candyAvg = c?.result || null;
      dataCache.ugGrad = u?.result || null;
    }
    render();
  }

  function readSnap() {
    try {
      const raw = root.localStorage?.getItem('gachamon-save-v1');
      if (raw && root.PCP_SAVE_SLIM?.slimFromRaw) return root.PCP_SAVE_SLIM.slimFromRaw(raw);
    } catch (_) {}
    return root.PCP_V4?.getSnapshot?.() || null;
  }

  function render() {
    if (!hostEl) return;
    const ic = root.PCP_MON_ICON;
    const snap = readSnap();
    const nav = LEGACY_TABS.map(t =>
      `<button type="button" class="pcp-seg-btn${tab === t.id ? ' active' : ''}" data-leg-tab="${t.id}">${t.label}</button>`
    ).join('');

    let content = '';
    if (tab === 'dex') {
      const spMap = dataCache.species?.sp || {};
      const allIds = Object.keys(spMap).map(Number).filter(id => id > 0 && id <= 721).sort((a, b) => a - b);
      const caught = new Set(snap?.dexCaught || []);
      const shiny = new Set(snap?.dexShiny || []);
      const missingNormal = allIds.filter(id => !caught.has(id));
      const missingShiny = allIds.filter(id => !shiny.has(id));
      content =
        `<section class="pcp-card">` +
        `<div class="pcp-card-hd"><span class="pcp-card-title">全国图鉴 #1–#721 收集总表</span>` +
        `<span class="pcp-badge-em">普通 ${caught.size}/${allIds.length || 721} · 异色 ${shiny.size}/${allIds.length || 721}</span></div>` +
        `<div style="font-size:11.5px;margin-bottom:6px;color:var(--pcp-text-secondary)">未捕获普通 (${missingNormal.length})：</div>` +
        `<div class="pcp-lineup-wrap">${missingNormal.slice(0, 36).map(id => ic ? ic.renderMonChipHtml({ id, name: ic.nameOf(id) }, { showLevel: false }) : `#${id}`).join('') || '🎉 普通全国图鉴已全齐！'}</div>` +
        `<div style="font-size:11.5px;margin:8px 0 6px;color:var(--pcp-text-secondary)">未拥有异色前36项 (${missingShiny.length})：</div>` +
        `<div class="pcp-lineup-wrap">${missingShiny.slice(0, 36).map(id => ic ? ic.renderMonChipHtml({ id, shiny: true, name: ic.nameOf(id) }, { showLevel: false }) : `#${id}`).join('') || '🎉 异色全国图鉴已全齐！'}</div>` +
        `</section>`;
    } else if (tab === 'bloc16') {
      const rows = (dataCache.blocGrad?.bosses || []).map(b =>
        `<tr><td>${ic ? ic.renderIconHtml(b.bossId, false, 22) : ''} <b>${ic ? ic.nameOf(b.bossId) : '#' + b.bossId}</b></td>` +
        `<td>${b.bestTeam?.stepLabel || ''}</td>` +
        `<td><div class="pcp-lineup-wrap">${(b.bestTeam?.ids || []).map(id => ic ? ic.renderIconHtml(id, true, 20) : id).join('')}</div></td></tr>`
      ).join('');
      content = `<section class="pcp-card"><table class="pcp-table"><thead><tr><th>首领</th><th>毕业阶段</th><th>10人毕业队</th></tr></thead><tbody>${rows || '<tr><td colspan="3">加载中…</td></tr>'}</tbody></table></section>`;
    } else if (tab === 'candy18') {
      const typesObj = dataCache.candyAvg?.types || {};
      const rows = Object.values(typesObj).filter(Boolean).map(t =>
        `<tr><td><b>${t.typeZh || t.type}</b></td><td style="color:var(--pcp-accent-emerald)">${t.avgFloor} 层</td>` +
        `<td><div class="pcp-lineup-wrap">${(t.ids || t.team?.map(x => x.id) || []).map(id => ic ? ic.renderIconHtml(id, true, 20) : id).join('')}</div></td></tr>`
      ).join('');
      content = `<section class="pcp-card"><table class="pcp-table"><thead><tr><th>属性</th><th>平均层数</th><th>6人毕业队</th></tr></thead><tbody>${rows || '<tr><td colspan="3">加载中…</td></tr>'}</tbody></table></section>`;
    } else {
      const biomes = dataCache.ugGrad?.biomes || dataCache.ugGrad || {};
      const rows = Object.entries(biomes).filter(([, v]) => v && typeof v === 'object' && (v.ids || v.team)).map(([k, v]) =>
        `<tr><td><b>${v.biomeZh || k}</b></td><td style="color:var(--pcp-accent-emerald)">${Math.round(v.expectedFloor || v.floor || 0)} 层</td>` +
        `<td><div class="pcp-lineup-wrap">${(v.ids || v.team?.map(x => x.id) || []).map(id => ic ? ic.renderIconHtml(id, true, 20) : id).join('')}</div></td></tr>`
      ).join('');
      content = `<section class="pcp-card"><table class="pcp-table"><thead><tr><th>地貌</th><th>预计层数</th><th>毕业三元组</th></tr></thead><tbody>${rows || '<tr><td colspan="3">加载中…</td></tr>'}</tbody></table></section>`;
    }

    hostEl.innerHTML =
      `<div class="pcp-app-shell" style="padding:8px">` +
      `<div class="pcp-topbar"><div class="pcp-seg-bar">${nav}</div></div>` +
      content +
      `</div>`;
  }

  function mountInline(el) {
    if (!el) return;
    hostEl = el;
    if (!el.dataset.bound) {
      el.dataset.bound = '1';
      el.addEventListener('click', (ev) => {
        const b = ev.target.closest?.('[data-leg-tab]');
        if (!b) return;
        tab = b.dataset.legTab;
        render();
      });
    }
    ensureLoaded();
  }

  if (root.document?.getElementById('pcp-legacy-root')) {
    mountInline(root.document.getElementById('pcp-legacy-root'));
  }

  root.PCP_LEGACY_V4 = Object.freeze({ version: '4.0.0', mountInline });
})(typeof globalThis !== 'undefined' ? globalThis : this);

;
/* --- MODULE: content/sidebar-nav.js --- */
/**
 * Poke'Catch Planner v4.0.0 — Non-Invasive Sidebar Navigation & Persistent Legacy Launcher (`sidebar-nav.js`)
 * Enforces:
 *   1. Native 「好友」 (`#tabs [data-screen="friends"]`) kept 100% untouched in original DOM position & click behavior!
 *   2. Standalone 「悬浮条」 toggle button mounted immediately above `.nav-grp[data-grp="hitech"]`.
 *   3. Collapsible `.nav-grp[data-grp="hitech"]` matching native Poke'Catch group structure & mobile `.sheet` drawer,
 *      purely event/MutationObserver-driven (ZERO 1600ms polling timers, ZERO pointer-events lockout!).
 *   4. Entries: `培养指南` (#1 Centerpiece) / `最优解` / `闪光狙击` / `未来前瞻` / `设置` / `经典原版`.
 *   5. Persistent 「经典原版」: opens floating non-blocking legacy workbench that NEVER auto-closes when clicking game tabs!
 */
(function (root) {
  'use strict';

  const LS_NAV_OPEN = 'pcp_v4_nav_open';
  const ext = root.browser || root.chrome;

  const NAV_ENTRIES = Object.freeze([
    { id: 'guide', label: '培养指南', iconRef: 'team' },
    { id: 'best', label: '最优解', iconRef: 'raid' },
    { id: 'snipe', label: '闪光狙击', iconRef: 'pokedex' },
    { id: 'forecast', label: '未来前瞻', iconRef: 'map' },
    { id: 'settings', label: '设置', iconRef: 'shop' },
    { id: 'legacy', label: '经典原版', iconRef: 'pension' }
  ]);

  let currentHiTechTab = 'guide';
  let legacyModalEl = null;

  function isPhoneViewport() {
    const pref = root.PCP_HUD_INSTANCE?.getPrefs?.()?.layout || 'auto';
    if (pref === 'phone') return true;
    if (pref === 'tablet') return false;
    try {
      return root.matchMedia('(max-width: 640px)').matches;
    } catch (_) {
      return (root.innerWidth || 1280) <= 640;
    }
  }

  function readGroupOpen() {
    try {
      return root.localStorage?.getItem(LS_NAV_OPEN) === '1';
    } catch (_) {
      return false;
    }
  }

  function writeGroupOpen(open) {
    try {
      root.localStorage?.setItem(LS_NAV_OPEN, open ? '1' : '0');
    } catch (_) {}
  }

  function cloneNativeIconHtml(refScreen) {
    const doc = root.document;
    const src =
      doc.querySelector(`#tabs [data-screen="${refScreen}"] .ic`) ||
      doc.querySelector('#tabs [data-screen="pokedex"] .ic') ||
      doc.querySelector('#tabs .ic');
    return src ? src.outerHTML : '<span class="ic" aria-hidden="true">✦</span>';
  }

  function ensureHiTechScreen() {
    const doc = root.document;
    let screen = doc.getElementById('screen-hitech');
    if (screen) return screen;
    const host = doc.querySelector('main') || doc.getElementById('app') || doc.querySelector('.screen')?.parentElement;
    if (!host) return null;
    screen = doc.createElement('section');
    screen.id = 'screen-hitech';
    screen.className = 'screen';
    screen.setAttribute('data-pcp-owner', 'hitech-screen');
    host.appendChild(screen);
    return screen;
  }

  function syncHudToggleButton() {
    const doc = root.document;
    const btn = doc?.querySelector('#tabs > [data-pcp-hud="1"]');
    if (!btn) return;
    const visible = !(root.PCP_HUD_INSTANCE?.isHidden?.());
    btn.classList.toggle('active', visible);
    btn.setAttribute('aria-pressed', String(visible));
    btn.setAttribute('title', visible ? '点击隐藏悬浮条' : '点击显示并恢复悬浮条');
  }

  function openPersistentLegacyPanel() {
    const doc = root.document;
    if (!doc) return;
    if (legacyModalEl && legacyModalEl.isConnected) {
      legacyModalEl.style.display = 'flex';
      return;
    }
    const url = ext?.runtime?.getURL ? ext.runtime.getURL('panel/legacy.html') : null;
    legacyModalEl = doc.createElement('section');
    legacyModalEl.className = 'pcp-legacy-modal';
    legacyModalEl.setAttribute('data-pcp-owner', 'legacy-modal');

    if (url) {
      legacyModalEl.innerHTML =
        `<header class="pcp-legacy-head">` +
        `<span>经典原版工作台 v4.0.0（切游戏页签保持常驻）</span>` +
        `<span style="display:inline-flex;gap:6px">` +
        `<button type="button" class="pcp-btn-ghost" data-legacy-act="to-v4">返回新版</button>` +
        `<button type="button" class="pcp-btn-ghost" data-legacy-act="close">关闭 ×</button>` +
        `</span>` +
        `</header>` +
        `<iframe src="${url}" title="经典原版规划器"></iframe>`;
    } else {
      // Userscript single-file mode: mount legacy workbench directly inside floating container
      legacyModalEl.innerHTML =
        `<header class="pcp-legacy-head">` +
        `<span>经典原版工作台 v4.0.0（常驻浮窗）</span>` +
        `<button type="button" class="pcp-btn-ghost" data-legacy-act="close">关闭 ×</button>` +
        `</header>` +
        `<div id="pcp-legacy-inline-host" style="flex:1 1 auto;overflow:auto;padding:10px"></div>`;
    }

    legacyModalEl.addEventListener('click', (ev) => {
      const act = ev.target.closest?.('[data-legacy-act]')?.dataset?.legacyAct;
      if (act === 'close') {
        legacyModalEl.style.display = 'none';
      } else if (act === 'to-v4') {
        legacyModalEl.style.display = 'none';
        openHiTechTab('guide');
      }
    });

    (doc.body || doc.documentElement).appendChild(legacyModalEl);
    if (!url && root.PCP_LEGACY_V4?.mountInline) {
      root.PCP_LEGACY_V4.mountInline(legacyModalEl.querySelector('#pcp-legacy-inline-host'));
    }
  }

  function openHiTechTab(tabId = 'guide') {
    const doc = root.document;
    if (!doc) return;

    const grp = doc.querySelector('#tabs .nav-grp[data-grp="hitech"]');
    // Always close mobile `.sheet` cleanly on selection so no backdrop or pointer block lingers!
    if (grp) grp.classList.remove('sheet');

    if (tabId === 'legacy') {
      // CRITICAL B-12 FIX: Open persistent floating legacy workbench WITHOUT hijacking active game screen,
      // and NEVER close it when the user clicks native game tabs!
      openPersistentLegacyPanel();
      return;
    }

    currentHiTechTab = NAV_ENTRIES.some(e => e.id === tabId) ? tabId : 'guide';
    const screen = ensureHiTechScreen();
    if (!screen) return;

    // Deactivate native screens cleanly and activate `#screen-hitech`
    doc.querySelectorAll('.screen.active').forEach((el) => {
      if (el !== screen) el.classList.remove('active');
    });
    screen.classList.add('active');

    doc.querySelectorAll('#tabs [data-screen].active').forEach(b => b.classList.remove('active'));
    syncActiveState();

    if (root.PCP_PANEL_V4?.mountInto) {
      root.PCP_PANEL_V4.mountInto(screen, currentHiTechTab);
    }
  }

  function syncActiveState() {
    const doc = root.document;
    const grp = doc?.querySelector('#tabs .nav-grp[data-grp="hitech"]');
    if (!grp) return;
    const screenOn = !!doc.getElementById('screen-hitech')?.classList.contains('active');
    const phone = isPhoneViewport();
    const expanded = phone ? grp.classList.contains('sheet') : readGroupOpen();

    if (phone) {
      grp.classList.remove('open');
    } else {
      grp.classList.remove('sheet');
      grp.classList.toggle('open', expanded);
    }

    const head = grp.querySelector('.nav-grp-h');
    const inner = grp.querySelector('.nav-grp-in');
    if (head) {
      head.setAttribute('aria-expanded', String(expanded));
      head.classList.toggle('active', screenOn && (phone || !expanded));
    }
    if (inner) inner.inert = !expanded;

    grp.querySelectorAll('[data-pcp-nav]').forEach((btn) => {
      btn.classList.toggle('active', screenOn && btn.dataset.pcpNav === currentHiTechTab);
    });
    syncHudToggleButton();
  }

  function mountSidebarNav() {
    const doc = root.document;
    const tabs = doc?.getElementById('tabs');
    if (!tabs) return false;

    // INVARIANT: Native 「好友」 (`#tabs [data-screen="friends"]`) MUST NEVER be moved inside `.nav-grp` or hijacked!
    const nativeFriends = tabs.querySelector('[data-screen="friends"]');
    let grp = tabs.querySelector('.nav-grp[data-grp="hitech"]');
    if (nativeFriends && grp && grp.contains(nativeFriends)) {
      grp.before(nativeFriends);
    }

    ensureHiTechScreen();

    if (!grp) {
      grp = doc.createElement('div');
      grp.className = 'nav-grp';
      grp.dataset.grp = 'hitech';
      grp.innerHTML =
        `<button class="nav-grp-h" type="button" aria-expanded="false" aria-controls="nav-grp-hitech">` +
        cloneNativeIconHtml('pokedex') +
        `<span class="l">高科技</span>` +
        `<span class="nav-chev" aria-hidden="true"></span>` +
        `</button>` +
        `<div class="nav-grp-in" id="nav-grp-hitech" inert>` +
        `<div><span class="nav-grp-t">高科技 v4.0</span></div>` +
        `</div>`;

      const anchor =
        tabs.querySelector(':scope > [data-screen="shop"]') ||
        tabs.querySelector(':scope > [data-screen="friends"]') ||
        tabs.lastElementChild;
      if (anchor) anchor.after(grp);
      else tabs.appendChild(grp);
    }

    const listHost = grp.querySelector('.nav-grp-in > div');
    if (listHost) {
      for (const item of NAV_ENTRIES) {
        let btn = listHost.querySelector(`[data-pcp-nav="${item.id}"]`);
        if (!btn) {
          btn = doc.createElement('button');
          btn.type = 'button';
          btn.dataset.pcpNav = item.id;
          btn.innerHTML = `${cloneNativeIconHtml(item.iconRef)}<span class="l">${item.label}</span>`;
          listHost.appendChild(btn);
        }
      }
    }

    // Standalone 「悬浮条」 toggle right above `.nav-grp[data-grp="hitech"]`!
    let hudBtn = tabs.querySelector(':scope > [data-pcp-hud="1"]');
    if (!hudBtn) {
      hudBtn = doc.createElement('button');
      hudBtn.type = 'button';
      hudBtn.dataset.pcpHud = '1';
      hudBtn.innerHTML = `${cloneNativeIconHtml('adventure')}<span class="l">悬浮条</span><span class="pcp-hud-dot" aria-hidden="true"></span>`;
    }
    if (hudBtn.nextElementSibling !== grp) {
      grp.before(hudBtn);
    }

    if (!hudBtn.dataset.bound) {
      hudBtn.dataset.bound = '1';
      hudBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const currentlyHidden = !!root.PCP_HUD_INSTANCE?.isHidden?.();
        root.PCP_HUD_INSTANCE?.setHidden?.(!currentlyHidden);
        if (currentlyHidden) root.PCP_HUD_INSTANCE?.setMini?.(false);
        syncHudToggleButton();
      });
    }

    const headBtn = grp.querySelector('.nav-grp-h');
    if (headBtn && !headBtn.dataset.bound) {
      headBtn.dataset.bound = '1';
      headBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (isPhoneViewport()) {
          const nextSheet = !grp.classList.contains('sheet');
          doc.querySelectorAll('#tabs .nav-grp.sheet').forEach(g => g.classList.remove('sheet'));
          grp.classList.toggle('sheet', nextSheet);
        } else {
          writeGroupOpen(!readGroupOpen());
        }
        syncActiveState();
      });
    }

    if (!grp.dataset.itemsBound) {
      grp.dataset.itemsBound = '1';
      grp.addEventListener('click', (ev) => {
        const navBtn = ev.target.closest?.('[data-pcp-nav]');
        if (!navBtn) return;
        ev.preventDefault();
        ev.stopPropagation();
        openHiTechTab(navBtn.dataset.pcpNav);
      });
    }

    // Listen to native game tab switches to deactivate `#screen-hitech` cleanly (while NEVER closing `legacyModalEl`!)
    if (!tabs.dataset.pcpNativeTabWatch) {
      tabs.dataset.pcpNativeTabWatch = '1';
      tabs.addEventListener('click', (ev) => {
        const nativeScreenBtn = ev.target.closest?.('[data-screen]');
        if (!nativeScreenBtn) return;
        const htScreen = doc.getElementById('screen-hitech');
        if (htScreen?.classList.contains('active')) {
          htScreen.classList.remove('active');
        }
        grp.classList.remove('sheet');
        requestAnimationFrame(syncActiveState);
      });
    }

    syncActiveState();
    return true;
  }

  function initSidebarNav() {
    const doc = root.document;
    if (!doc) return;
    if (!mountSidebarNav()) {
      const obs = new MutationObserver(() => {
        if (mountSidebarNav()) obs.disconnect();
      });
      obs.observe(doc.documentElement, { childList: true, subtree: true });
    }
  }

  root.PCP_SIDEBAR_NAV = Object.freeze({
    NAV_ENTRIES,
    initSidebarNav,
    mountSidebarNav,
    openHiTechTab,
    openPersistentLegacyPanel,
    syncHudToggleButton,
    getCurrentTab: () => currentHiTechTab
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);

;
/* --- MODULE: content/bootstrap.js --- */
/**
 * Poke'Catch Planner v4.0.0 — Single-Owner Read-Only Content Bootstrap (`bootstrap.js`)
 * Orchestrates:
 *   1. Strictly read-only game save synchronization (`gachamon-save-v1`) with domain-fingerprint isolation
 *      so volatile battle ticks (`money`, `battles`, `wildN`, intra-level `xp`) trigger ZERO solver recomputes!
 *   2. Global Pokémon sprite & Chinese species dictionary preload (`PCP_MON_ICON`).
 *   3. Fixed-height single-line HUD (`PCP_HUD`), non-invasive Sidebar Navigation (`PCP_SIDEBAR_NAV`),
 *      Single-Ownership Native Cards (`PCP_NATIVE_CARDS`), Two-Tier Idle Precomputation (`PCP_IDLE_SCHEDULER`),
 *      Local 3-Snapshot Auto-Backup (`PCP_LOCAL_VAULT`), and MV3-safe Remote JSON Hot-Update (`PCP_REMOTE_CONFIG`).
 */
(function (root) {
  'use strict';

  if (root.__PCP_V4_BOOTSTRAPPED__) return;
  root.__PCP_V4_BOOTSTRAPPED__ = true;

  const SAVE_KEY = 'gachamon-save-v1';
  const ext = root.browser || root.chrome;
  const ACTIONS = root.PCP_ACTIONS;
  const CACHE = root.PCP_RESULT_CACHE;

  let lastRawSave = null;
  let latestSnapshot = null;
  let lastCombatFingerprint = '';

  function readRawGameSave() {
    try {
      return root.localStorage ? root.localStorage.getItem(SAVE_KEY) : null;
    } catch (_) {
      return null;
    }
  }

  function syncSnapshot() {
    const raw = readRawGameSave();
    if (!raw) return latestSnapshot;
    if (raw === lastRawSave && latestSnapshot) return latestSnapshot;
    lastRawSave = raw;
    if (root.PCP_SAVE_SLIM?.slimFromRaw) {
      try {
        latestSnapshot = root.PCP_SAVE_SLIM.slimFromRaw(raw);
      } catch (_) {}
    }
    return latestSnapshot;
  }

  function computeAggregateCombatSig(snap) {
    if (!snap || !CACHE) return '';
    return [
      snap.today,
      CACHE.combatRosterHash(snap.mons, m => !m.link89),
      CACHE.borrowedPoolHash(snap),
      CACHE.domainFingerprint('candyLine', snap),
      CACHE.domainFingerprint('underground', snap)
    ].join('||');
  }

  function requestCompute(action, payload = {}) {
    const req = ACTIONS.createRequest(action, payload);
    // Support in-page direct worker fallback (e.g. Tampermonkey / Violentmonkey userscript mode!)
    if (!ext?.runtime?.sendMessage && root.PCP_SIM_WORKER?.handleRequest) {
      return root.PCP_SIM_WORKER.handleRequest(req).then((res) => {
        if (!res || !res.ok) throw new Error(res?.error?.message || 'Direct compute failed');
        return res;
      });
    }
    if (!ext?.runtime?.sendMessage) {
      return Promise.reject(new Error('Extension runtime unavailable'));
    }
    return new Promise((resolve, reject) => {
      ext.runtime.sendMessage(req, (res) => {
        if (ext.runtime.lastError) return reject(new Error(ext.runtime.lastError.message));
        if (!res || !res.ok) return reject(new Error(res?.error?.message || 'Compute request failed'));
        resolve(res);
      });
    });
  }

  async function preloadSpeciesNames() {
    if (!root.PCP_MON_ICON) return;
    if (root.__PCP_INLINE_SPECIES_MAP__) {
      root.PCP_MON_ICON.setSpeciesMap(root.__PCP_INLINE_SPECIES_MAP__);
      return;
    }
    try {
      const url = ext?.runtime?.getURL ? ext.runtime.getURL('data/species.json') : null;
      if (!url) return;
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        if (json?.sp) root.PCP_MON_ICON.setSpeciesMap(json.sp);
      }
    } catch (_) {}
  }

  function checkSaveTick() {
    const raw = readRawGameSave();
    if (!raw || raw === lastRawSave) return;
    const snap = syncSnapshot();
    if (!snap) return;

    // Silent local 3-snapshot auto-backup (throttled internally to >=10 min & distinct digest, 0 network calls!)
    root.PCP_LOCAL_VAULT?.maybeCaptureSnapshot?.(raw).catch(() => {});

    // CRITICAL PERFORMANCE INVARIANT: Compare volatile-isolated combat fingerprint!
    // Normal 1-2.8s battle ticks (`money`, `battles`, `wildN`, intra-level `xp`) produce IDENTICAL `sig`,
    // resulting in ZERO worker calls and ZERO layout jumping!
    const sig = computeAggregateCombatSig(snap);
    if (sig === lastCombatFingerprint) return;
    lastCombatFingerprint = sig;

    root.PCP_NATIVE_CARDS?.hydrateFromWorker?.(snap);
  }

  function bootAll() {
    syncSnapshot();
    preloadSpeciesNames().then(() => {
      root.PCP_NATIVE_CARDS?.scheduleRender?.();
    });

    if (root.PCP_HUD?.createHudController && !root.PCP_HUD_INSTANCE) {
      root.PCP_HUD_INSTANCE = root.PCP_HUD.createHudController();
    }

    root.PCP_SIDEBAR_NAV?.initSidebarNav?.();
    root.PCP_NATIVE_CARDS?.initNativeCards?.();

    if (root.PCP_IDLE_SCHEDULER?.createIdleScheduler && !root.PCP_IDLE_INSTANCE) {
      root.PCP_IDLE_INSTANCE = root.PCP_IDLE_SCHEDULER.createIdleScheduler({
        getSnapshot: () => latestSnapshot || syncSnapshot(),
        dispatchCompute: requestCompute
      });
    }

    if (root.PCP_REMOTE_CONFIG?.refreshRemoteConfig) {
      root.PCP_REMOTE_CONFIG.refreshRemoteConfig().then((r) => {
        if (r?.data && root.document) {
          root.PCP_REMOTE_CONFIG.applyThemeTokensToDocument(root.document, r.data);
        }
      }).catch(() => {});
    }

    if (latestSnapshot) {
      lastCombatFingerprint = computeAggregateCombatSig(latestSnapshot);
      const raw = readRawGameSave();
      if (raw) root.PCP_LOCAL_VAULT?.maybeCaptureSnapshot?.(raw).catch(() => {});
      root.PCP_NATIVE_CARDS?.hydrateFromWorker?.(latestSnapshot);
    }

    // Lightweight 2.5s read-only check (O(1) string pointer/length equality when save unchanged!)
    setInterval(checkSaveTick, 2500);
  }

  root.PCP_V4 = Object.freeze({
    version: '4.0.0',
    readRawGameSave,
    syncSnapshot,
    getSnapshot: () => latestSnapshot || syncSnapshot(),
    requestCompute,
    checkSaveTick
  });

  if (root.document) {
    if (root.document.readyState === 'loading') {
      root.document.addEventListener('DOMContentLoaded', bootAll, { once: true });
    } else {
      bootAll();
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);

