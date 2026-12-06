"""Makes the charts for MOTION_AND_CAMERA_GUIDE.md into reference/motion/. Run from video/: python3 tools/make_motion_figs.py"""
import numpy as np, matplotlib, os; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Circle, Rectangle, FancyArrowPatch, Wedge
os.makedirs("reference/motion", exist_ok=True)
BG="#14171f"; FG="#e8ecf4"; Y="#ffd84a"
def style(ax): ax.set_facecolor(BG); [s.set_color("#3a3f52") for s in ax.spines.values()]; ax.tick_params(colors=FG); ax.xaxis.label.set_color(FG); ax.yaxis.label.set_color(FG); ax.title.set_color(Y)
u=np.linspace(0,1,200); cl=lambda k: np.clip(k,0,1); sm=lambda x: cl(x)**2*(3-2*cl(x)); ez=lambda x: 0.55*cl(x)+0.45*sm(x)
fig,ax=plt.subplots(figsize=(8,4),facecolor=BG); style(ax)
ax.plot(u,u,color="#8a93a8",label="linear (robotic, never for the camera)"); ax.plot(u,sm(u),color="#5ad0ff",label="sm(u): smooth start and stop (objects, UI, flips)"); ax.plot(u,ez(u),color=Y,lw=3,label="ez(u): camera default, gentle start, still moving at the end")
ax.set_title("Easing curves used in the code"); ax.set_xlabel("time through the shot u (0 to 1)"); ax.set_ylabel("how far along the move"); ax.legend(facecolor=BG,labelcolor=FG,fontsize=8,loc="lower right"); fig.savefig("reference/motion/easing.png",dpi=130,bbox_inches="tight",facecolor=BG); plt.close()
fig,axs=plt.subplots(1,5,figsize=(13,4.6),facecolor=BG)
sizes=[("EXTREME WIDE\nestablish the place\nfov 44-50, camera\n20-60 m away, high",0.12),("WIDE\nplace + people\nfov 48-56, 6-9 m",0.3),("MEDIUM\nwaist up, 2 people\nfov 44-52, 3-4 m",0.55),("CLOSE-UP\nface fills 60% width\nfov 34-40, 1.2-2 m",0.95),("INSERT\nobject only (ticket,\nphone, sign) fov 26-42",None)]
for ax,(t,sc) in zip(axs,sizes):
    ax.set_facecolor("#1f2a38"); ax.set_xlim(0,1); ax.set_ylim(0,1.78); ax.set_xticks([]); ax.set_yticks([]); ax.set_title(t,color=Y,fontsize=8)
    for s in ax.spines.values(): s.set_color("#3a3f52")
    if sc: ax.add_patch(Circle((0.5,0.75+sc*0.2),sc*0.36,color="#f6e8d0",ec="#2a1a1e",lw=2)); ax.add_patch(Rectangle((0.5-sc*0.18,0.1),sc*0.36,sc*0.3,color="#d8586a",ec="#2a1a1e"))
    else: ax.add_patch(Rectangle((0.2,0.7),0.6,0.4,color="#ffe36a",ec="#2a1a1e",lw=2)); ax.text(0.5,0.9,"$250,000",ha="center",color="#333",fontsize=8)
    ax.add_patch(Rectangle((0,0),1,0.42,color="#000",alpha=0.28)); ax.text(0.5,0.18,"caption zone\n(bottom 25%)",ha="center",color="#fff",fontsize=7)
fig.suptitle("Shot sizes in a 9:16 frame",color=FG); fig.savefig("reference/motion/shot_sizes.png",dpi=130,bbox_inches="tight",facecolor=BG); plt.close()
fig,axs=plt.subplots(2,3,figsize=(12,7.4),facecolor=BG)
def base(ax,title):
    ax.set_facecolor("#1f2a38"); ax.set_xlim(-6,6); ax.set_ylim(-3,7); ax.set_aspect("equal"); ax.set_xticks([]); ax.set_yticks([]); ax.set_title(title,color=Y,fontsize=9)
    ax.add_patch(Circle((0,4),0.6,color="#f6e8d0",ec="#2a1a1e")); ax.text(0,4,"subject",ha="center",va="center",fontsize=7,color="#333")
def cam(ax,x,y,ang,c="#5ad0ff"): ax.add_patch(Wedge((x,y),1.6,ang-24,ang+24,color=c,alpha=0.35)); ax.add_patch(Circle((x,y),0.25,color=c))
def arr(ax,a,b,c=Y,rad=0): ax.add_patch(FancyArrowPatch(a,b,arrowstyle="-|>",mutation_scale=18,color=c,lw=2.5,connectionstyle=f"arc3,rad={rad}"))
base(axs[0,0],"PUSH IN: story gets closer (most used)\nfov narrows 52 to 44 at the same time"); cam(axs[0,0],0,-2,90); arr(axs[0,0],(0,-2),(0,1.6))
base(axs[0,1],"PULL BACK: reveal the surprise"); cam(axs[0,1],0,1.5,90); arr(axs[0,1],(0,1.5),(0,-2.2))
base(axs[0,2],"SIDE DOLLY: drift past props,\nlook-at stays on the subject"); cam(axs[0,2],-4,0,45); arr(axs[0,2],(-4,0),(3.5,0))
base(axs[1,0],"ORBIT: show the room around a person\n(15 to 40 degrees only)"); cam(axs[1,0],-3,0,60); arr(axs[1,0],(-3.6,-0.5),(3.6,-0.5),Y,0.5)
base(axs[1,1],"PAN / TILT: camera stays, look-at moves\n(follow a walker, read a sign)"); cam(axs[1,1],0,-2,70); arr(axs[1,1],(-2.5,3.8),(2.5,3.8),"#ff8a8a")
base(axs[1,2],"CRANE / BIRD'S-EYE: high wide shots\ncamera y 9 to 26 m, looks down 30-45 deg"); cam(axs[1,2],0,-1,90); axs[1,2].text(0,-2.6,"camera rises while it moves in",ha="center",color=FG,fontsize=8); arr(axs[1,2],(0,-1),(0,1.8))
fig.suptitle("Camera moves, seen from above",color=FG); fig.savefig("reference/motion/camera_moves.png",dpi=130,bbox_inches="tight",facecolor=BG); plt.close()
at=[0,5.1,8.7,13.3,16.5,20.5,23.6,28.5,30.7,34.1,37.0,40.0,43.7,47.3,51.6,53.6,58.5]
ids=["open","enter","hand","ticket","pretend","ask","refuse","calendar","ombud","alone","report","wall","money","rules","honest","end"]
fig,ax=plt.subplots(figsize=(12,3.2),facecolor=BG); style(ax)
for i,n in enumerate(ids):
    d=at[i+1]-at[i]; ax.barh(0,d,left=at[i],color=("#5ad0ff" if i%2 else "#2f9f93"),edgecolor=BG,height=0.5); ax.text(at[i]+d/2,0,f"{n}\n{d:.1f}s",ha="center",va="center",fontsize=7,color="#001")
ax.set_yticks([]); ax.set_xlabel("seconds"); ax.set_title("Pacing of a 58-second video: 16 shots, each 2.7 to 5.1 s (lottery video)")
fig.savefig("reference/motion/pacing.png",dpi=130,bbox_inches="tight",facecolor=BG); plt.close()
t=np.linspace(0,3,400); fig,axs=plt.subplots(2,1,figsize=(8,5),facecolor=BG,sharex=True)
for a in axs: style(a)
axs[0].plot(t,np.sin(t*7),color="#5ad0ff"); axs[0].set_title("Walk: leg swing = sin(t x 7 x gait), about 1.1 steps per second"); axs[0].set_ylabel("leg swing")
axs[1].plot(t,np.sin(t*2.4)*1.2,color="#ff8a8a",label="body bob (about 1 cm)"); axs[1].plot(t,np.maximum(0,np.sin(t*0.9))**6*6,color=Y,label="gesture pulse: quiet, then a quick arm lift"); axs[1].legend(facecolor=BG,labelcolor=FG,fontsize=7); axs[1].set_xlabel("seconds"); axs[1].set_title("Idle: breathing bob and rare gestures")
fig.savefig("reference/motion/walk_idle.png",dpi=130,bbox_inches="tight",facecolor=BG); plt.close()
print("ok")
