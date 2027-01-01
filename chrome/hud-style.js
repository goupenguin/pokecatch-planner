globalThis.pcpHudStyle220=`
/* Leave room for the forecast above the original Start button. */
#candy-root .cr-body[data-pcp-cf224]{gap:6px}
#candy-root [data-pcp=training-fold]>summary{font:650 15px/1.45 system-ui;box-sizing:border-box}
@media(max-width:560px),(max-height:880px){
  #candy-root .cr-body[data-pcp-cf224] .cr-hero{height:clamp(70px,10vh,110px)}
}
/* The 4.0.1 launcher can run in another extension world and redraw after us.
   Suppress just its own HUD and overlapping planner slots, never native controls. */
html[data-pcp-inst] #pcp-v4-hud.pcp-hud-root[data-pcp-owner=hud],
html[data-pcp-inst] .pcp-native-slot:is([data-pcp-slot=casino],[data-pcp-slot=raid-hub],[data-pcp-slot=team-green],[data-pcp-slot=evt-picker],[data-pcp-slot=taste-modal]),
html[data-pcp-inst] #tabs>[data-pcp-hud="1"],
html[data-pcp-inst] #tabs>.nav-grp[data-grp=hitech]:not([data-pcp=nav408]),
html[data-pcp-inst] [data-pcp=minbar][data-disabled408],
#tabs [data-pcp=nav408] [hidden]{display:none!important}
#tabs>[data-pcp=hud408],#tabs [data-pcp=nav408] button{display:flex;align-items:center;gap:7px;padding:7px 9px;width:100%;box-sizing:border-box;text-align:left;color:inherit;font:inherit;font-weight:650;cursor:pointer;border:0;border-radius:9px;background:transparent;min-height:36px}
#tabs>[data-pcp=hud408]:hover,#tabs [data-pcp=nav408] button:hover,#tabs [data-pcp=nav408] button[aria-expanded=true]{background:#8c9dc320}
#tabs [data-pcp=nav408]{min-width:0;position:relative}
#tabs [data-pcp=nav408] [data-pcp-nav]{padding-left:25px;font-size:.9em}
#tabs [data-pcp=hud408] i{width:7px;height:7px;border-radius:50%;background:#8795aa;margin-left:auto}
#tabs [data-pcp=hud408][aria-pressed=true] i{background:#64dbaa}
#tabs [data-pcp=nav408] .nav-grp-h:after{content:'▾';margin-left:auto}
#tabs [data-pcp=nav408] .nav-grp-h[aria-expanded=true]:after{transform:rotate(180deg)}
html.pcp-night #screen-adventure canvas.weather-fx{visibility:hidden!important}
html.pcp-night #screen-adventure :is(.art,.sprite,.shiny-glint,.tglow,.sprbox img){filter:none!important;box-shadow:none!important}
html.pcp-night #screen-adventure :is(.shiny-glint,.tglow){animation-play-state:paused!important}
html.pcp-night [data-pcp=minbar] :is(.pcp-lv,.pcp-wgrid,.pcp-wgrid-h,[data-pcp=perfline]){display:none!important}
[data-pcp=fbar]{background:#1b2332!important;box-shadow:0 -2px 16px #0002;border-color:#384a61!important}
[data-pcp=fbar] [data-pcp=tbclock]{font:600 14px/1.5 system-ui!important;background:none!important;color:#d2e3f4!important;border:none!important}
[data-pcp=hud-actions]{display:flex;gap:4px;align-items:center;flex-wrap:wrap;flex:1 0 100%;min-width:0}
[data-pcp=minbar].mini [data-pcp=hud-actions]{display:contents}
[data-pcp=minbar].mini [data-pcp=hud-actions] :is([data-pcp=afk],[data-pcp=btn]){display:none!important}
[data-pcp=hud-actions] [data-pcp=btn]{position:relative;min-height:34px;padding:4px 10px;font:700 13px system-ui;border:none;border-radius:10px;color:#081b32;touch-action:manipulation}
[data-pcp=afk]{display:inline-flex;align-items:center;gap:5px;padding:4px 7px;min-height:34px;border-radius:10px;border:1px solid #405169;background:#1b2332;color:#d2e3f4;font:600 13px/1.4 system-ui;touch-action:manipulation}
[data-pcp=afk] i{display:block;width:31px;height:18px;background:#48576b;border-radius:15px;position:relative}
[data-pcp=afk] i:before{content:'';position:absolute;top:3px;left:3px;width:12px;height:12px;border-radius:50%;background:white}
[data-pcp=afk][aria-checked=true] i{background:#74e2c6}
[data-pcp=afk][aria-checked=true] i:before{left:16px;background:#14202a}
[data-pcp=fbar][data-edge=snap]{box-shadow:inset 0 3px #74e2c6}
[data-pcp=fbar][data-edge=fold]{box-shadow:inset 0 3px #ffda99}
[data-pcp=grip-r]{position:fixed;z-index:2147483647;width:42px;height:42px;clip-path:polygon(100% 0,100% 100%,0 100%);touch-action:none;cursor:nwse-resize;border-bottom-right-radius:14px;background:linear-gradient(135deg,transparent 52%,#1e3047 54%)}
[data-pcp=grip-r] i{position:absolute;bottom:4px;right:4px;width:15px;height:15px;border:solid #98cbee;border-width:0 4px 4px 0;border-radius:0 0 11px 0;pointer-events:none}
[data-pcp=grip-r]:is(:active,:focus-visible) i{border-color:#74e2c6}
[data-pcp=minbar][data-afk="1"] :is(.pcp-lv,.pcp-foot,.pcp-wildmod,.pcp-wgrid,[data-pcp=perfline]){display:none!important}
[data-pcp=minbar][data-afk="1"]:not(.mini){height:auto!important;min-height:40px!important;max-height:24vh!important}
[data-pcp=minbar]{align-items:flex-start!important;text-align:left!important;font-size:15px!important;line-height:1.5!important}
[data-pcp=minbar] [data-pcp=clock]{font-size:18px!important;line-height:1.35;padding:1px 6px;border-radius:8px;color:#ffe27a!important;font-weight:800!important;background:#1a2248cc;border:1px solid #ffd66688;text-shadow:0 0 6px #ffd666aa,0 1px 0 #000;letter-spacing:.04em;min-width:3.6em;text-align:center}
[data-pcp=minbar] .pcp-mb-body{display:flex!important;flex-direction:column;align-items:flex-start!important;gap:1px;flex:1 1 auto;overflow:visible!important;white-space:normal!important}
[data-pcp=minbar] .pcp-ml{display:block;white-space:normal;overflow-wrap:anywhere;max-width:100%;font-weight:600}
[data-pcp=minbar] .pcp-ml:nth-child(n+3){display:none}
[data-pcp=minbar] .pcp-ic{display:inline-block;width:1.6em;text-align:center;margin-right:2px}
@media (max-width:699px){
[data-pcp=minbar]{gap:8px!important;padding:6px 12px!important;left:4px!important;right:78px!important;transform:none!important;max-width:none!important;width:auto!important;box-sizing:border-box!important;overflow:visible!important;font-size:16.5px!important}
[data-pcp=minbar] [data-pcp=clock]{font-size:19px!important}
[data-pcp=minbar] .pcp-ml:nth-child(n+3){display:block}
[data-pcp=minbar] .pcp-ml:nth-child(n+5){display:none}
}
[data-pcp=minbar]{left:8px!important;right:auto!important;bottom:auto!important;transform:none!important;width:auto!important;max-width:min(420px,calc(100vw - 16px))!important;padding:5px 10px!important;border-radius:18px!important;gap:6px!important;font-size:15px!important;align-items:center!important;cursor:grab}
[data-pcp=minbar] [data-pcp=clock]{font-size:17px!important;line-height:22px!important;min-width:3.4em!important}
[data-pcp=minbar] .pcp-mb-body{flex-direction:row!important;align-items:center!important;gap:6px!important;white-space:nowrap!important;overflow:hidden!important}
[data-pcp=minbar] .pcp-ml{display:none!important;white-space:normal!important;overflow:visible;text-overflow:clip;overflow-wrap:anywhere;max-width:min(420px,calc(100vw - 90px));font-size:15px}
[data-pcp=minbar] .pcp-ml.on{display:block!important}
[data-pcp=minbar] .pcp-more{font-size:12px;opacity:.8;flex:none}
[data-pcp=minbar].sized{max-width:calc(100vw - 8px)!important;align-items:flex-start!important;border-radius:14px!important;padding:5px 26px 5px 10px!important;box-sizing:border-box!important}
[data-pcp=minbar].sized .pcp-mb-body{flex-direction:column!important;align-items:flex-start!important;white-space:normal!important;gap:1px!important;flex:1 1 auto}
[data-pcp=minbar].sized .pcp-ml{display:none!important;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;overflow-wrap:anywhere;max-width:100%!important;line-height:1.35;font-size:15px}
[data-pcp=minbar].sized .pcp-ml.on{display:block!important}
[data-pcp=minbar].mini [data-pcp=hudgrip]{display:none!important}
[data-pcp=minbar].mini{padding:4px 9px!important;border-radius:16px!important}
[data-pcp=minbar].mini .pcp-mb-body{display:none!important}
[data-pcp=minbar].mini [data-pcp=clock]{display:none!important}
[data-pcp=minbar] .pcp-mini-ic{display:none;font-size:16px;line-height:1.2}
[data-pcp=minbar].mini[data-mode] .pcp-mb-body,[data-pcp=minbar].mini [data-pcp=hud-lights],[data-pcp=minbar].mini [data-pcp=foot],[data-pcp=minbar].mini [data-pcp=wildmod],[data-pcp=minbar].mini [data-pcp=wgrid],[data-pcp=minbar].mini [data-pcp=lvbox],[data-pcp=minbar].mini [data-pcp=hudgrip]{display:none!important}
[data-pcp=minbar] [data-pcp=hud-lights]{display:inline-flex;align-items:center;gap:2px;flex:none;margin-right:2px;touch-action:manipulation}
[data-pcp=minbar] [data-pcp=hud-tl]{display:inline-flex;align-items:center;justify-content:center;width:28px;min-width:28px;height:30px;padding:0;margin:0;border:0;background:transparent;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;flex:none}
[data-pcp=minbar] [data-pcp=hud-tl] span{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:50%;font:900 12px/18px -apple-system,sans-serif;color:rgba(50,0,0,.78);box-shadow:inset 0 0 0 1px rgba(0,0,0,.25),0 1px 2px rgba(0,0,0,.35);pointer-events:none;transition:transform .08s ease}
@media(max-width:430px){[data-pcp=minbar] [data-pcp=hud-tl]{width:30px;min-width:30px;height:32px}[data-pcp=minbar] [data-pcp=hud-tl] span{width:19px;height:19px;font-size:13px;line-height:19px}}
[data-pcp=minbar].mini[data-mode]{width:auto!important;min-width:0!important;max-width:none!important;padding:4px 8px!important;border-radius:16px!important;flex-wrap:nowrap!important;cursor:pointer}
[data-pcp=minbar].mini .pcp-mini-ic{display:inline-flex;min-width:90px;cursor:pointer;font-size:24px;min-height:44px;align-items:center;justify-content:center}
[data-pcp=minbar].mini .pcp-mini-ic::after{content:'展开';font:700 16px sans-serif;margin-left:6px}
[data-pcp=minbar].mini[data-paused="0"] [data-pcp=pause]{width:54px;min-height:40px;padding:3px 1px!important;box-sizing:border-box}
[data-pcp=minbar].mini[data-paused="1"] [data-pcp=pause]{max-width:48vw;white-space:normal!important}
[data-pcp=minbar].mini[data-paused="1"] [data-pcp=pause]{display:inline-block!important;visibility:visible!important;pointer-events:auto!important;flex:none!important}

[data-pcp=minbar] .pcp-ml .pcp-sub{display:block;font-size:12px;font-weight:600;opacity:.92;line-height:1.3;margin-top:1px}
[data-pcp=minbar]{background:linear-gradient(180deg,rgba(26,32,58,var(--pcp-op,.78)),rgba(14,18,34,var(--pcp-op,.78)))!important}
[data-pcp=minbar]{flex-wrap:wrap!important}
[data-pcp=minbar] .pcp-foot{display:flex;flex-wrap:wrap;align-items:center;gap:4px;flex:1 0 100%;width:100%;margin-top:2px;padding-top:2px;border-top:1px solid #ffffff1a;box-sizing:border-box}
[data-pcp=minbar] .pcp-foot button,[data-pcp=minbar] .pcp-foot select{min-height:28px;height:auto;border-radius:6px;font:700 11.5px/1.2 sans-serif;padding:3px 8px;border:1px solid #ffd666aa;background:#2a3558;color:#f4f7ff}
[data-pcp=minbar] .pcp-foot select{max-width:150px;padding:0 2px}
[data-pcp=minbar] .pcp-foot button.pcp-go{background:#2b8a3e;border-color:#ffd666}
[data-pcp=minbar] .pcp-foot button.pcp-stop{background:#d6336c;border-color:#fff}
[data-pcp=minbar] .pcp-foot button.pcp-rst{background:#4a5568;border-color:#8a93a8;color:#fff;font-size:11px;padding:0 8px}
[data-pcp=minbar] .pcp-foot .pcp-op{display:flex;align-items:center;gap:2px;font:600 10px/1 sans-serif;opacity:.85}
[data-pcp=minbar] .pcp-foot input[type=range]{width:56px;height:12px;margin:0;accent-color:#6ab0ff}
[data-pcp=minbar] .pcp-wgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(44px,1fr));gap:3px;width:100%;margin-top:4px;margin-bottom:2px}
[data-pcp=minbar] .pcp-wgrid-h{grid-column:1/-1;font:700 12px/1.2 sans-serif;opacity:.95;margin:2px 0 0}
[data-pcp=minbar] .pcp-wc{position:relative;display:block;padding:0;overflow:hidden;aspect-ratio:1/1;border-radius:6px;background:#ffffff12;border:1px solid #ffffff22}
[data-pcp=minbar] .pcp-priority{position:relative;border:2px solid #ffd44d!important;box-shadow:0 0 0 1px #ffae19,0 0 12px #ffcf4699!important}
[data-pcp=minbar] .pcp-priority::before{content:"";position:absolute;inset:-2px;border-radius:inherit;z-index:2;pointer-events:none;box-shadow:inset 0 0 0 2px #fff7c2,0 0 10px 1px #ffd84d!important;opacity:.78}
@media(prefers-reduced-motion:no-preference){[data-pcp=minbar] .pcp-priority::before{animation:pcpGoldShimmer 2.4s ease-in-out infinite!important}}
@keyframes pcpGoldShimmer{0%,100%{opacity:.42}35%{opacity:1}55%{opacity:.58}75%{opacity:.95}}
[data-pcp=minbar] .pcp-wc img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;transform-origin:50% 80%;transform:scale(2.2);image-rendering:pixelated;display:block}
[data-pcp=minbar] .pcp-wc b{position:absolute;left:2px;top:1px;z-index:1;font:800 9px/1 sans-serif;opacity:.95;text-shadow:0 0 2px #000,0 0 2px #000,1px 1px 0 #000,-1px -1px 0 #000}
[data-pcp=minbar] .pcp-wc .pcp-evo{position:absolute;right:1px;bottom:0;z-index:1;font:800 9px/1 sans-serif;font-style:normal;color:#ffe27a;text-shadow:0 0 2px #000,0 0 2px #000}
[data-pcp=minbar] .pcp-wgrid.fold .pcp-wc{display:none}
[data-pcp=minbar] .pcp-wgrid-h{cursor:pointer}
[data-pcp=minbar] .pcp-wgrid{cursor:pointer}
[data-pcp=minbar] .pcp-wildmod{width:100%;margin-top:4px;padding:6px 8px;border-radius:10px;background:#1a2748cc;border:1.5px solid #ffd666aa;cursor:pointer;box-sizing:border-box}
[data-pcp=minbar] .pcp-wildmod b{color:#ffe27a}
[data-pcp=minbar] .pcp-wildmod small{display:block;margin-top:2px;opacity:.92;font-weight:600;line-height:1.3}
[data-pcp=minbar] .pcp-wc.sh{border:1.5px solid #ffd666;box-shadow:0 0 0 1px #ffd66699,0 0 8px #ffd666aa;background:#ffd66633}
[data-pcp=minbar] .pcp-wc.sh.pcp-priority{overflow:visible!important;border-radius:50%!important;border:2px solid #ffd84d!important;background:radial-gradient(circle,rgba(255,220,90,.42) 0%,rgba(255,190,40,.18) 70%,rgba(255,174,25,.08) 100%)!important;box-shadow:0 0 0 1.5px #fff5b8,0 0 12px #ffd84ddd!important}
[data-pcp=minbar] .pcp-wc.sh.pcp-priority img{border-radius:50%;clip-path:circle(48% at 50% 50%)}
[data-pcp=minbar].sized .pcp-ml.pcp-priority,[data-pcp=minbar][data-mode=large] .pcp-ml.pcp-priority{padding:4px 7px!important}
[data-pcp=minbar] .pcp-wc.sh b{color:#ffe27a;opacity:1}
[data-pcp=minbar] .pcp-wc.sh::after{content:"✨";position:absolute;top:-5px;right:-3px;font-size:10px}
[data-pcp=minbar] .pcp-lv{display:grid;grid-template-columns:repeat(auto-fill,minmax(146px,1fr));gap:2px 3px;width:100%;margin-top:3px;font:700 10.5px/1.15 sans-serif}
[data-pcp=minbar] .pcp-lv .pcp-lvh{grid-column:1/-1;font:600 10px/1.2 sans-serif;opacity:.85}
[data-pcp=minbar] .pcp-lv i{font-style:normal}
[data-pcp=minbar] .pcp-lv i.y{color:#ffd23f}[data-pcp=minbar] .pcp-lv i.r{color:#ff7b7b}
[data-pcp=minbar] .pcp-lv i.g{color:#79edb3}
[data-pcp=minbar] .pcp-lv .pcp-lc{flex-wrap:wrap;max-width:100%}
[data-pcp=minbar] .pcp-lc{position:relative;display:flex;align-items:center;gap:4px;padding:0 3px 0 0;border-radius:5px;background:#ffffff0d;border:1px solid #ffffff14;white-space:nowrap;overflow:hidden}
[data-pcp=minbar] .pcp-lc img{width:18px;height:18px;image-rendering:pixelated;flex:none}
[data-pcp=minbar] .pcp-lc i.na{color:#9aa3b8;font-weight:600}
[data-pcp=minbar] .pcp-lc i.ok{opacity:.75}
[data-pcp=minbar] .pcp-lc u{position:absolute;left:0;bottom:0;text-decoration:none;font:700 8px/1 sans-serif;color:#1a1f33;background:#c9d2e6;border-radius:0 3px 0 4px;padding:1px 2px}

@media (max-width:480px){
[data-pcp=minbar] .pcp-mb-body{white-space:normal!important;min-width:0!important}
[data-pcp=minbar] .pcp-ml,[data-pcp=minbar].sized .pcp-ml{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;overflow-wrap:anywhere;word-break:normal;max-width:calc(100vw - 70px)!important;line-height:20px!important;font-size:14px!important;padding:1px 0}
}
[data-pcp=minbar] .pcp-ml,[data-pcp=minbar].sized .pcp-ml{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;overflow-wrap:anywhere!important}
[data-pcp=minbar]{box-shadow:none!important;text-shadow:none!important}
[data-pcp=minbar][data-mode=small] [data-pcp=lvbox],[data-pcp=minbar][data-mode=small] [data-pcp=wgrid],[data-pcp=minbar][data-mode=small] [data-pcp=wildmod],[data-pcp=minbar][data-mode=medium] [data-pcp=wgrid],[data-pcp=minbar][data-mode=medium] [data-pcp=wildmod]{display:none!important}
[data-pcp=minbar][data-mode=large] .pcp-mb-body{flex-direction:column!important;align-items:flex-start!important;white-space:normal!important}
[data-pcp=minbar][data-mode=large] .pcp-ml{display:block!important}[data-pcp=minbar][data-story="1"] [data-pcp=perfline],[data-pcp=minbar][data-story="1"] [data-pcp=wildmod],[data-pcp=minbar][data-story="1"] [data-pcp=wgrid],[data-pcp=minbar][data-story="1"] [data-pcp=lvbox]{display:none!important}@media(max-width:430px){[data-pcp=minbar].sized{max-width:min(400px,calc(100vw - 12px))!important;max-height:40vh!important;overflow:auto!important;padding:4px 8px!important}[data-pcp=minbar][data-mode=small]{width:auto!important;max-width:calc(100vw - 12px)!important;flex-wrap:nowrap!important;align-items:center!important;border-radius:999px!important;white-space:nowrap!important}[data-pcp=minbar][data-mode=small] .pcp-mb-body{display:flex!important;flex-direction:row!important;white-space:nowrap!important;overflow:hidden!important}[data-pcp=minbar][data-mode=small] .pcp-ml.on{white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;max-width:55vw!important}[data-pcp=minbar][data-mode=small] .pcp-sub,[data-pcp=minbar][data-mode=small] [data-pcp=hudgrip]{display:none!important}[data-pcp=minbar] .pcp-foot{gap:3px}[data-pcp=minbar] .pcp-wgrid{grid-template-columns:repeat(auto-fill,minmax(35px,1fr))}[data-pcp=minbar][data-mode=small]:not(.mini){flex-wrap:wrap!important;border-radius:16px!important}[data-pcp=minbar]:not(.mini) .pcp-foot{flex:1 0 100%!important;width:100%!important}}
[data-pcp=minbar].sized .pcp-mb-body,[data-pcp=minbar][data-mode=large] .pcp-mb-body{flex-direction:row!important;flex-wrap:wrap!important;align-items:center!important;gap:0 8px!important}
[data-pcp=minbar].sized .pcp-ml,[data-pcp=minbar][data-mode=large] .pcp-ml{line-height:1.3!important;font-size:13px!important;padding:0!important}
[data-pcp=minbar] .pcp-ic{width:auto;margin-right:2px}
[data-pcp=minbar] .pcp-foot{flex-wrap:wrap!important;gap:3px;margin:2px 0 0;padding:2px 0 0}
[data-pcp=minbar].sized:not(.mini){min-width:min(144px,calc(100vw - 12px));overflow-y:auto!important;overscroll-behavior:contain;align-content:flex-start}
@media(min-width:431px){[data-pcp=minbar].sized:not(.mini){max-height:calc(100vh - 8px);max-height:calc(100dvh - 8px)}}
[data-pcp=minbar].sized.scrollable:not(.mini){touch-action:pan-y!important}
[data-pcp=minbar] [data-pcp=clock]{touch-action:none}
@media(max-width:430px){[data-pcp=minbar].sized:not(.mini){padding-right:26px!important}}
[data-pcp=minbar] .pcp-foot button{white-space:nowrap;flex:none}
[data-pcp=minbar] .pcp-foot [data-pcp=autorst]:empty{display:none!important}
[data-pcp=minbar] .pcp-foot [data-pcp=autorst] select{flex-basis:54px!important}
[data-pcp=minbar] .pcp-foot [data-pcp=autorst] span{min-width:0;overflow-wrap:anywhere}
[data-pcp=minbar] .pcp-lv .pcp-lc{box-sizing:border-box}
[data-pcp=minbar] .pcp-lc i{white-space:normal;overflow-wrap:anywhere}
[data-pcp=minbar][data-mode=small] [data-pcp=wgrid-toggle],[data-pcp=minbar][data-mode=medium] [data-pcp=wgrid-toggle]{display:none!important}
[data-pcp=minbar] .pcp-foot [data-pcp=wgrid-toggle]{flex:none;padding:3px 7px;font-size:11px}
[data-pcp=minbar] .pcp-foot select{max-width:120px;min-width:0}
[data-pcp=minbar] .pcp-wgrid.fold{display:none!important}
[data-pcp=minbar] .pcp-wgrid{margin:2px 0 0}
[data-pcp=minbar] .pcp-lv{display:flex;flex:0 0 100%;flex-wrap:wrap;align-items:center;gap:2px;width:100%;margin:2px 0 0;font:700 10px/1.1 sans-serif}
[data-pcp=minbar] .pcp-lv-toggle{flex:none;border:0;border-radius:5px;min-height:24px;padding:3px 7px;background:#ffffff19;color:#fff;font:700 11px/1.2 sans-serif;cursor:pointer}
[data-pcp=minbar] .pcp-lc{gap:2px;padding:0 2px 0 0}
[data-pcp=minbar] .pcp-lc img{width:15px;height:15px}
[data-pcp=minbar] .pcp-wildmod{margin-top:2px;padding:3px 5px}
[data-pcp=minbar] .pcp-wildmod small{margin-top:0}

[data-pcp=minbar] [data-pcp=hud-more]{font:600 12px/1.2 sans-serif;color:white;min-height:31px;padding:4px 9px;cursor:pointer;background:#ffffff16;border:1px solid #ffffff36;border-radius:8px;touch-action:manipulation}
[data-pcp=minbar]:is(.mini,[data-afk="1"],[data-story="1"]) [data-pcp=hud-more],
[data-pcp=minbar][data-compact="1"] :is([data-pcp=perfline],[data-pcp=wgrid],[data-pcp=lvbox]),
[data-pcp=minbar]:is([data-compact="1"],[data-story="1"]) [data-pcp=wgrid-toggle]{display:none!important}
/* Reset is a primary action in both compact and story HUDs. Leave the resize corner free. */
[data-pcp=minbar][data-mode] .pcp-foot{padding:4px 25px 0 0;gap:5px}
[data-pcp=minbar] .pcp-foot :is(button,select){min-height:34px!important;font:600 12px/1.3 system-ui,sans-serif;touch-action:manipulation;box-sizing:border-box}
[data-pcp=minbar] .pcp-foot [data-pcp=autorst] select{min-width:72px;max-width:100%;text-overflow:ellipsis}
[data-pcp=minbar] .pcp-foot .pcp-go{background:#176052;border-color:#47bc9d;padding:4px 8px}
[data-pcp=minbar] .pcp-foot .pcp-stop{background:#862d42;border-color:#e7808a;padding:4px 8px}
[data-pcp=minbar] [data-pcp=autorst] span{flex:1 1 78px}
[data-pcp=minbar] [data-pcp=autorst] span+span,[data-pcp=minbar] [data-pcp=autorst] label~span{flex-basis:100%}

[data-pcp=minbar][data-mode]:not(.mini){box-sizing:border-box!important;border:1px solid #91a9c04a!important;border-radius:17px!important;background:rgba(14,26,40,var(--pcp-op,.86))!important;padding:7px 10px 10px!important;gap:4px!important;box-shadow:0 5px 18px #020b1638!important;max-height:min(58dvh,540px)!important;overflow:auto!important;scrollbar-width:thin;align-items:center!important}
[data-pcp=minbar]:not(.mini) [data-pcp=hud-drag]{display:flex;align-items:center;justify-content:center;min-width:26px;flex:1;cursor:grab;touch-action:none;height:36px}
[data-pcp=hud-drag]:before{content:"";width:min(56%,52px);height:4px;border-radius:6px;background:#91a7bb96}
[data-pcp=minbar].mini :is([data-pcp=hud-drag],[data-pcp=hudgrip],[data-pcp=hud-count]){display:none!important}
[data-pcp=minbar][data-mode] [data-pcp=clock]{background:none!important;border:0!important;padding:0 4px!important;font:650 15px/36px system-ui!important;font-variant-numeric:tabular-nums!important;color:#e6f1ff!important;box-shadow:none!important}
[data-pcp=minbar] [data-pcp=hud-tl]{min-width:35px!important;width:35px!important;height:36px!important}
[data-pcp=minbar][data-mode]:not(.mini) .pcp-mb-body{width:100%!important;flex:1 0 100%!important;display:flex!important;flex-direction:column!important;align-items:stretch!important;gap:0!important;border-block:1px solid #ffffff18;padding-block:3px}
[data-pcp=minbar][data-mode] .pcp-mb-body .pcp-ml.on{display:flex!important;align-items:center!important;gap:6px;box-sizing:border-box;max-width:100%!important;width:100%!important;min-height:32px;font:550 13px/1.45 system-ui!important;padding:5px 3px!important;color:#e6f1ff}
[data-pcp=minbar][data-mode] .pcp-mb-body .pcp-ml:not(.on){display:none!important}
[data-pcp=minbar] .pcp-ml[data-pcp-jump]:after{content:'›';margin-left:auto;color:#83cdbb;font-size:17px}
[data-pcp=minbar] .pcp-mlt{flex:1;min-width:0;overflow-wrap:anywhere}
[data-pcp=minbar] [data-pcp=hudgrip]{width:34px!important;height:34px!important;font-size:17px!important;right:1px!important;bottom:0!important}
[data-pcp=minbar][data-mode] :is([data-pcp=hud-more],[data-pcp=pause],[data-pcp=hud-count]){border:none!important;border-radius:10px!important;background:#ffffff10!important;font:600 13px/1.3 system-ui!important;min-height:34px!important;padding:6px 10px!important;color:#cfe0f0!important;cursor:pointer;touch-action:manipulation}
[data-pcp=minbar] [data-pcp=hud-reset]{font:600 12px/1.2 sans-serif;color:white;min-height:34px;padding:4px 10px;cursor:pointer;background:#ffffff16;border:none;border-radius:9px;touch-action:manipulation}
[data-pcp=minbar]:is(.mini,[data-compact="1"],[data-afk="1"]) [data-pcp=hud-reset]{display:none!important}
[data-pcp=minbar] [data-pcp=hud-count][hidden]{display:none!important}
[data-pcp=minbar][data-mode] [data-pcp=pause][aria-pressed=true]{background:#ffd478!important;color:#132139!important}
[data-pcp=minbar] :focus-visible{outline:2px solid #70e3c6;outline-offset:-2px}
[data-pcp=minbar][data-mode][data-afk="1"] [data-pcp=hud-actions]{box-sizing:border-box;padding-right:24px}
[data-pcp=minbar][data-mode] [data-pcp=hud-actions] :is([data-pcp=hud-more],[data-pcp=pause],[data-pcp=hud-count]){padding:5px 7px!important;font-size:12px!important}
[data-pcp=minbar] .pcp-target{position:relative;flex:1 1 75px;min-width:0;display:flex;align-items:center;gap:3px;box-sizing:border-box;min-height:34px;padding:4px 6px;border-radius:8px;border:1px solid #4b627d;background:#213650;color:#fff}
[data-pcp=minbar] .pcp-target b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;font:600 12px/1.4 system-ui}
[data-pcp=minbar] .pcp-target:after{content:'▾';color:#c2d3ee}
[data-pcp=minbar] .pcp-target:focus-within{outline:2px solid #70e3c6}
[data-pcp=minbar] .pcp-foot [data-pcp=autorst] select{position:absolute;inset:0;width:100%;height:100%;min-width:0;opacity:0;cursor:pointer}
[data-pcp=minbar] .pcp-foot button.pcp-go{background:#176052;border-color:#47bc9d}
[data-pcp=minbar] .pcp-foot button.pcp-stop{background:#862d42;border-color:#e7808a}
[data-pcp=minbar] .pcp-foot [data-pcp=autorst] button{min-height:40px;border-radius:10px;padding-inline:10px}
[data-pcp=minbar] .pcp-foot [data-pcp=autorst] button.pcp-go{color:#082c38;background:linear-gradient(115deg,#78f1ce,#69caff);border-color:#99e9ed;font-weight:750}
[data-pcp=minbar] .pcp-target{min-height:42px;padding:4px 9px;border-radius:10px;background:linear-gradient(110deg,#19374c,#19293f);border-color:#39617d}
[data-pcp=minbar] .pcp-target small{display:block;overflow:hidden;text-overflow:ellipsis;font:500 10px/1.45 system-ui;color:#afd5ec}
[data-pcp=minbar] .pcp-target:after{color:#78e6d8}
[data-pcp=minbar][data-mode][data-afk="1"]:not(.mini){max-height:max(150px,38dvh)!important}

@media(max-width:640px){
  [data-pcp=minbar][data-nav540]{visibility:hidden!important;pointer-events:none!important}
  #tabs.side-nav>[data-pcp=hud408],#tabs.side-nav>[data-pcp=nav408]{position:relative;flex:1 1 0;min-width:0;width:auto}
  #tabs.side-nav>[data-pcp=hud408],#tabs.side-nav [data-pcp=nav408]>.nav-grp-h{padding:0;gap:0;display:flex;align-items:center;justify-content:center;font:700 19px/1 system-ui;min-width:0;white-space:nowrap}
  #tabs.side-nav [data-pcp=nav408] .nav-grp-h:after{display:none}
  #tabs.side-nav [data-pcp=hud408] i{position:absolute;right:1px;top:3px}
  #tabs.side-nav #pcp-tech408{position:absolute;z-index:2;bottom:calc(100% + 12px);right:0;min-width:155px;max-height:62dvh;overflow-y:auto;overscroll-behavior:contain;border:1px solid var(--line);border-radius:14px;padding:5px;background:var(--panel,#1b2332);box-shadow:0 4px 22px #0006}
  #tabs.side-nav #pcp-tech408 button{flex:none;display:block;height:42px;padding:6px 12px;font:650 14px/1.3 system-ui;text-align:left;white-space:nowrap}
}
[data-pcp=minbar].mini[data-fold540],
[data-pcp=minbar][data-hide540]{visibility:hidden!important;pointer-events:none!important}
html[data-pcp-pick540] :is(#pcp-boss-hud-strip[data-pcp-owner="boss-hud"],[data-pcp=mark]){display:none!important}
html:root>[data-pcp=minbar][data-mode][data-batch540]{min-height:0!important;max-height:calc(50dvh - 48px)!important;overflow-y:auto!important}
@media(max-width:600px){
  [data-pcp=minbar].mini .pcp-mini-ic{min-width:44px!important}
  [data-pcp=minbar].mini .pcp-mini-ic::after{content:none}
}
html[data-pcp-waiting] [data-pcp=minbar]:not(.mini)::before{content:'其他页面正在操作 · 本页等候';display:block;color:#ffdc96;font-size:12px}
html[data-pcp-waiting] [data-pcp=minbar].mini{outline:2px solid #ffcd73}
[data-pcp=minbar][data-mode].mini{box-sizing:border-box!important;max-width:calc(100vw - 8px)!important;padding:3px 5px 3px 9px!important;gap:5px!important;border:1px solid #7f9cbb!important;border-radius:18px!important;background:linear-gradient(135deg,#223651,#102139)!important;box-shadow:0 3px 10px #04112455,inset 0 1px #ffffff24!important}
[data-pcp=minbar][data-mode].mini .pcp-mini-ic{display:inline-flex!important;min-width:0!important;align-items:center;gap:7px;min-height:40px;white-space:nowrap;cursor:pointer;touch-action:none}
[data-pcp=minbar][data-mode].mini .pcp-mini-ic::after{content:none!important}
[data-pcp=minbar].mini .pcp-mini-ic::before{content:'';display:block;flex:none;width:17px;height:17px;border-radius:50%;border:1.5px solid #081429;background:radial-gradient(circle,#fff 0 17%,#19263f 18% 31%,transparent 32%),linear-gradient(#ff635e 43%,#19263f 44% 56%,#f6fbff 57%);transform:rotate(-18deg);box-shadow:inset -2px -2px #15264420}
[data-pcp=minbar].mini .pcp-mini-copy{display:flex;min-width:0;flex-direction:column;align-items:center;gap:2px}
[data-pcp=minbar].mini .pcp-mini-time{font:800 20px/21px system-ui,sans-serif!important;font-variant-numeric:tabular-nums!important;color:#fff!important;letter-spacing:.4px}
[data-pcp=minbar].mini .pcp-mini-note{font:650 11px/15px system-ui,sans-serif!important;color:#ffe18b;max-width:116px;overflow:hidden;text-overflow:ellipsis}
[data-pcp=minbar].mini .pcp-mini-note:empty{display:none}
[data-pcp=minbar][data-mode].mini [data-pcp=hud-actions]>:not([data-pcp=pause]){display:none!important}
[data-pcp=minbar][data-mode].mini[data-paused="0"] [data-pcp=pause]{width:36px!important;min-width:36px!important;font-size:0!important;min-height:38px!important;background:#ffffff12!important}
[data-pcp=minbar][data-mode].mini[data-paused="0"] [data-pcp=pause]::before{content:"Ⅱ";font:900 15px/1 sans-serif;color:#cde0f7}
[data-pcp=minbar][data-mode].mini[data-paused="1"] [data-pcp=pause]{max-width:40vw!important}
[data-pcp=minbar][data-mode=small] .pcp-ml .pcp-lock-info{display:block!important;white-space:normal!important}
[data-pcp=minbar].mini .pcp-mini-note{max-width:min(155px,55vw)}.pcp-daily{display:grid;grid-template-columns:repeat(auto-fit,minmax(60px,1fr));gap:5px;margin:4px 0;width:100%;box-sizing:border-box;flex:none}
.pcp-daily [data-daily]{--accent:#68e7d1;position:relative;overflow:hidden;margin:0;display:grid;grid-template-columns:auto auto;place-content:center;align-items:center;gap:0 3px;min-height:49px;border-radius:10px;background:#162e44;color:var(--accent);border:1px solid #36516b;cursor:pointer;box-sizing:border-box;padding:4px 0;font:600 15px/20px system-ui}
.pcp-daily [data-daily=candy]{--accent:#ffaccd}
.pcp-daily [data-daily=bloc]{--accent:#ffc270}
.pcp-daily [data-daily=raid],.pcp-daily [data-daily=world]{--accent:#b4c6ff}
.pcp-daily [data-daily] b{color:inherit;font:750 12px/18px system-ui;white-space:nowrap}
.pcp-daily [data-daily] small{grid-column:1/-1;color:#dbeaff;font:600 11px/17px system-ui;text-align:center}
.pcp-daily [data-daily] i{height:3px;position:absolute;left:0;bottom:0;background:var(--accent)}
.pcp-daily [data-daily]:focus-visible{outline:2px solid #fff}

  [data-pcp=minbar][data-mode]:not(.mini) .pcp-mb-body .pcp-daily{display:grid!important;order:-1}
  [data-pcp=minbar][data-mode]:not([data-mode=large]) .pcp-mb-body:not(.show-detail) .pcp-ml:not([data-stone-pin]) .pcp-sub:not(.pcp-lock-info){display:none}
  .pcp-mini-daily{font:700 11px/14px system-ui;color:#ffd78e}
  .pcp-mini-daily:empty{display:none}[data-pcp=minbar].mini [data-pcp=boss-live],[data-pcp=minbar].mini [data-pcp=stone-live]{display:none!important}[data-pcp=minbar][data-mode]:not(.mini){gap:4px!important;padding:5px 8px 7px!important;border-radius:14px!important;align-items:center!important}
[data-pcp=minbar][data-mode]:not(.mini) [data-pcp=hud-tl]{width:42px!important;min-width:42px!important;height:34px!important}
[data-pcp=minbar] [data-pcp=hud-tl] span{width:25px!important;height:25px!important;border-radius:50%!important;font:800 17px/25px system-ui!important;box-shadow:inset 0 0 0 1px #0002!important;color:#172131!important}
[data-pcp=minbar][data-mode]:not(.mini) [data-pcp=hud-drag]{min-width:24px;height:34px}
[data-pcp=minbar][data-mode]:not(.mini) [data-pcp=clock]{font:700 14px/32px system-ui!important;color:#91e7da!important}
[data-pcp=minbar][data-mode]:not(.mini) .pcp-mb-body{gap:3px!important;min-width:0;overflow:visible!important}
[data-pcp=minbar][data-mode]:not(.mini) .pcp-mb-body .pcp-ml.on{order:-3;min-height:35px;line-height:1.35!important;font-size:13px!important;border-radius:9px;box-sizing:border-box;padding:5px 7px!important}
[data-pcp=minbar][data-mode] .pcp-ml[data-pcp-jump]{background-color:#ffffff09;cursor:pointer;touch-action:pan-y}
[data-pcp=minbar] [data-pcp-jump]:active{filter:brightness(1.3)}
[data-pcp=minbar][data-mode] .pcp-ml.on :is([data-pcp=warnx],[data-pcp=wlcancel],[data-pcp=wlnotice-x]){order:3;min-height:32px!important;min-width:32px!important;flex:none}
[data-pcp=minbar][data-mode]:not(.mini) .pcp-mb-body .pcp-daily{order:2!important;margin:0;display:flex!important;gap:4px;overflow-x:auto;scrollbar-width:thin}
[data-pcp=minbar] .pcp-daily [data-daily]{flex:1 0 60px;min-height:41px;box-sizing:border-box;padding:2px 3px;touch-action:pan-x pan-y}
[data-pcp=minbar][data-mode]:not(.mini) [data-pcp=hud-actions]{padding-right:25px;box-sizing:border-box;gap:4px}
[data-pcp=minbar][data-mode]:not(.mini) [data-pcp=hud-actions]>button{min-height:34px!important;flex:1 0 auto;margin:0!important;padding:4px 6px!important}
[data-pcp=minbar][data-mode].mini .pcp-mini-daily{display:none!important}
[data-pcp=minbar][data-mode].mini .pcp-mini-note{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:min(52vw,175px)!important}

[data-pcp=minbar][data-mode] [data-pcp=hud-lights]{display:inline-flex!important;flex:none!important;gap:0;order:-10}
[data-pcp=minbar][data-mode].mini{flex-wrap:nowrap!important;gap:3px!important;padding:2px 5px!important}
[data-pcp=minbar][data-mode].mini [data-pcp=hud-tl]{width:32px!important;min-width:32px!important;height:38px!important}
[data-pcp=minbar][data-mode].mini [data-pcp=hud-tl] span{width:21px!important;height:21px!important;font-size:15px!important}
[data-pcp=minbar][data-mode].mini .pcp-mini-ic:before{display:none!important}
[data-pcp=minbar][data-mode].mini .pcp-mini-note{max-width:clamp(62px,calc(100vw - 184px),140px)!important}
[data-pcp=minbar][data-mode].mini[data-paused="1"] [data-pcp=pause]{font-size:0!important;max-width:64px!important}
[data-pcp=minbar][data-mode].mini[data-paused="1"] [data-pcp=pause]::before{content:"▶ 恢复";font:700 12px system-ui}
@media(min-width:641px){
  html[data-pcp-rail540] #topbar .tb-sep{min-width:212px}
}
@media(max-width:640px){
  [data-pcp=minbar][data-mode].mini[data-event416]{padding-block:0!important}
  [data-pcp=minbar][data-mode].mini[data-event416] .pcp-mini-ic,
  [data-pcp=minbar][data-mode].mini[data-event416] [data-pcp=hud-tl],
  [data-pcp=minbar][data-mode].mini[data-event416][data-paused="0"] [data-pcp=pause]{min-height:36px!important;height:36px!important}
  [data-pcp=minbar][data-mode].mini[data-event416] .pcp-mini-copy{gap:0}
}
[data-pcp=minbar][data-mode] .guide107{display:flex;flex-direction:column;align-items:flex-start;box-sizing:border-box;width:100%;order:-5;gap:3px;border:1px solid #295454;background:#133238;border-radius:10px;color:#8de9d6;padding:7px 10px;font:650 13px/1.4 system-ui;overflow-wrap:anywhere;white-space:normal}
[data-pcp=minbar][data-mode] .guide107 small{font:500 12px/1.4 system-ui;color:#c2d8e2}
/* Only planner-owned inserts. Never restyle a game button or the friends menu. */
html[data-pcp-inst] :is([data-pcp-slot600="pension-eta"],[data-pcp="eggs171"],[data-pcp="training-fold"]){
  box-sizing:border-box;border:1px solid #344a65!important;border-radius:12px!important;
  background:#162235!important;color:#eef5ff!important;box-shadow:none!important;font-variant-numeric:tabular-nums
}
html[data-pcp-inst] [data-pcp-slot600="pension-eta"]{
  padding:7px 10px!important;line-height:1.5!important
}
html[data-pcp-inst] [data-pcp-pen-actions678]>button{
  min-height:38px!important;border-radius:9px!important;line-height:1.4!important;
  font:600 13px/1.4 system-ui,sans-serif!important;white-space:normal;flex:1 1 auto;max-width:100%
}
html[data-pcp-inst] [data-pcp-pen-actions678]>button:disabled{color:#b1bfd3!important;background:#202f44!important}
html[data-pcp-inst] [data-pcp-pen-pair730]{padding:7px 9px;border-radius:8px;background:#112e38;color:#b0f1e5;font-size:13px!important}
html[data-pcp-inst] [data-pcp="nav408"] button[aria-expanded=true]{background:#193f46;color:#99eada}
html[data-pcp-inst] :is([data-pcp="nav408"],[data-pcp="minbar"],[data-pcp-pen-actions678]) button:focus-visible{outline:2px solid #91eddd;outline-offset:-2px}
`;
