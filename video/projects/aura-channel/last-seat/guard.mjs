// Runs one render command, tells GitHub how far it is (progress.txt on the autopilot-status release, every 3 minutes),
// and stops it if nothing has been written for STALE minutes, so make.mjs can go on from the finished pieces.
import fs from"fs";import path from"path";import os from"os";import{spawn,spawnSync}from"child_process";
const args=process.argv.slice(2),parts=path.resolve("out/film.mp4_parts"),STALE=Number(process.env.GUARD_STALE||30)*60e3,EVERY=Number(process.env.GUARD_EVERY||180)*1e3,t0=Date.now();
const files=()=>{try{return fs.readdirSync(parts)}catch{return[]}};
const newest=()=>Math.max(t0,...files().map(f=>{try{return fs.statSync(path.join(parts,f)).mtimeMs}catch{return 0}}));
const c=spawn(process.execPath,args,{stdio:["ignore","inherit","inherit"],detached:process.platform!=="win32"});
let killed=false;
const kill=()=>{killed=true;if(process.platform==="win32")spawnSync("taskkill",["/PID",String(c.pid),"/T","/F"]);else try{process.kill(-c.pid,"SIGKILL")}catch{}};
const tell=()=>{const quiet=Math.round((Date.now()-newest())/60e3),s=`time: ${new Date().toISOString()}\npieces ready: ${files().filter(f=>f.endsWith(".ok")).length} of 21\nrunning for: ${Math.round((Date.now()-t0)/60e3)} min\nlast written: ${quiet} min ago\nmemory free: ${(os.freemem()/2**30).toFixed(1)} of ${(os.totalmem()/2**30).toFixed(0)} GB\nQ: ${process.env.Q}\n`;
 const f=path.resolve("out/progress.txt");try{fs.writeFileSync(f,s)}catch{}
 if(!process.env.GUARD_LOCAL){const u=spawn("gh",["release","upload","autopilot-status",f,"--clobber","-R","omarjamilkheiralla-jpg/al-lahjah"],{stdio:"ignore",windowsHide:true});u.on("error",()=>{})}
 if(Date.now()-newest()>STALE&&!killed){console.log("RENDER STUCK, nothing written for",quiet,"min: stopping it");kill()}};
tell();const iv=setInterval(tell,EVERY);
c.on("error",e=>{console.log("Error",e.message);process.exit(1)});
c.on("exit",code=>{clearInterval(iv);process.exit(killed?1:code??1)});
