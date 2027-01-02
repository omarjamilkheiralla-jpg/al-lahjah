// Renders the casino film with Blender 4.3.2 on the laptop's graphics card. Never on its processor.
// RERENDER: "...-test" = a few frames at four sizes with their times; "...-full-<quality>" = all 750 frames.
// Everything lives in %LOCALAPPDATA%\ut-blender; finished frames are kept, so after a stop it goes on where it was.
import fs from "fs"; import path from "path"; import os from "os"; import crypto from "crypto"; import { spawn, spawnSync } from "child_process"; import { fileURLToPath } from "url";
const here = path.dirname(fileURLToPath(import.meta.url)), video = path.resolve(here, "..", ".."), engine = path.join(video, "blender", "ut_engine");
const stamp = fs.readFileSync(path.join(here, "RERENDER"), "utf8").trim(), test = stamp.endsWith("-test");
const home = path.join(process.env.UT_HOME || process.env.LOCALAPPDATA || os.homedir(), "ut-blender"), work = path.join(home, "casino-" + stamp);
const NAME = "blender-4.3.2-windows-x64", URL_ = `https://download.blender.org/release/Blender4.3/${NAME}.zip`, SHA = "933a62a770c941e316535f893629ff106ddd2aa5a956f0081ec557439073d4f6";
fs.mkdirSync(work, { recursive: true });
const say = m => { const l = `${new Date().toISOString()} ${m}`; console.log(l); fs.appendFileSync(path.join(work, "progress.txt"), l + "\n"); };
const tell = () => { if (process.env.UT_LOCAL) return; const f = path.join(home, "casino.txt"); try { fs.copyFileSync(path.join(work, "progress.txt"), f); } catch { return; } const u = spawn("gh", ["release", "upload", "autopilot-status", f, "--clobber", "-R", "omarjamilkheiralla-jpg/al-lahjah"], { stdio: "ignore", windowsHide: true }); u.on("error", () => {}); };
const stop = m => { say("Error: " + m); tell(); setTimeout(() => process.exit(1), 8000); return new Promise(() => {}); };

async function blender() {
  if (process.env.UT_BLENDER) return process.env.UT_BLENDER;
  const exe = path.join(home, NAME, "blender.exe");
  if (fs.existsSync(exe)) return exe;
  const zip = path.join(home, NAME + ".zip");
  if (!fs.existsSync(zip)) {
    say("downloading Blender 4.3.2 (405 MB) from blender.org"); tell();
    const r = spawnSync("curl.exe", ["-L", "--fail", "--retry", "5", "-C", "-", "-o", zip + ".part", URL_], { stdio: "inherit", windowsHide: true });
    if (r.status !== 0) return stop("download did not finish; the next try goes on from here");
    fs.renameSync(zip + ".part", zip);
  }
  const h = crypto.createHash("sha256"); for await (const c of fs.createReadStream(zip)) h.update(c);
  if (h.digest("hex") !== SHA) { fs.unlinkSync(zip); return stop("the Blender download was damaged, deleted it"); }
  say("unpacking Blender");
  const r = spawnSync("tar", ["-xf", zip, "-C", home], { stdio: "inherit", windowsHide: true });
  if (r.status !== 0 || !fs.existsSync(exe)) return stop("unpacking Blender failed");
  fs.unlinkSync(zip);
  return exe;
}
function facts() {                                       // what graphics card and driver is this?
  if (process.platform !== "win32") return;
  const r = spawnSync("powershell", ["-NoProfile", "-Command", "Get-CimInstance Win32_VideoController | ForEach-Object { $_.Name + ' | driver ' + $_.DriverVersion + ' | ' + $_.DriverDate.ToString('yyyy-MM-dd') }; Get-ChildItem C:\\Windows\\System32\\amdhip64*.dll -ErrorAction SilentlyContinue | ForEach-Object { $_.Name + ' ' + $_.VersionInfo.FileVersion }"], { encoding: "utf8", windowsHide: true });
  for (const l of (r.stdout || "").split(/\r?\n/)) if (l.trim()) say("card: " + l.trim());
}
const count = d => { try { return fs.readdirSync(d).filter(f => /^\d+\.png$/.test(f)).length; } catch { return 0; } };
function run(exe, args, name) {
  return new Promise(done => {
    const c = spawn(exe, ["-b", "--factory-startup", "-P", ...args], { cwd: engine, windowsHide: true, env: { ...process.env, UT_REQUIRE_GPU: process.env.UT_ALLOW_CPU ? "" : "1", UT_ENGINE: stamp.includes("-eevee") ? "eevee" : "", UT_BENCH: process.env.UT_BENCH || (stamp.includes("-eevee") ? "motion,hd,final" : "motion,preview,hd,final") } });
    const log = fs.createWriteStream(path.join(work, name + ".log")); let last = Date.now();
    const see = b => { log.write(b); last = Date.now(); for (const l of b.toString().split("\n")) if (!/Shadow buffer/.test(l) && /^\[UT\] (GPU|no GPU|EEVEE|BENCH|cast|done|checks)|Error|error:|Traceback/.test(l)) say(l.trim().slice(0, 300)); };
    c.stdout.on("data", see); c.stderr.on("data", see);
    const iv = setInterval(() => { if (!test) say(`frames ready: ${count(path.join(work, "frames_" + quality))} of 750, memory free ${(os.freemem() / 2 ** 30).toFixed(1)} GB`); tell(); if (Date.now() - last > 20 * 60e3) { say("nothing happened for 20 min, stopping it"); process.platform === "win32" ? spawnSync("taskkill", ["/PID", String(c.pid), "/T", "/F"]) : c.kill("SIGKILL"); } }, 120e3);
    c.on("error", e => { say("Error " + e.message); clearInterval(iv); done(1); });
    c.on("exit", code => { clearInterval(iv); log.end(); if (code === 7) fs.writeFileSync(path.join(work, "NO_GPU"), "1"); done(code ?? 1); });
  });
}
const quality = test ? "motion" : stamp.split("-full-")[1] || "hd", ep = path.join(engine, "episodes", "casino_clock_tower", "episode.json");
if (fs.existsSync(path.join(work, "NO_GPU"))) { console.log("Error: Blender found no graphics card in an earlier try; waiting for a new stamp"); process.exit(1); }
say(`start ${stamp}`); tell();
facts(); tell();
const exe = await blender();
if (test) {
  const r = await run(exe, [path.join(engine, "run.py"), "--", ep, "--gpu", "--no-qa", "--quality", "motion", "--probe", path.join(here, "bench.py"), "--out", work], "test");
  if (r !== 0 || !count(path.join(work, "bench"))) await stop("the test did not finish, code " + r);
} else {
  for (let i = 0; i < 4 && count(path.join(work, "frames_" + quality)) < 750; i++) await run(exe, [path.join(engine, "run.py"), "--", ep, "--gpu", "--no-qa", "--force", "--rest", "0.4", "--quality", quality, "--out", work], "render" + i);
  if (count(path.join(work, "frames_" + quality)) < 750) await stop("not all frames are there yet; the next try goes on");
}
const frames = path.join(work, test ? "bench" : "frames_" + quality), tmp = path.join(work, "clean.mp4");
const e = await run(exe, [path.join(engine, "tools", "encode.py"), "--", frames, tmp, test ? "1" : "30"], "encode");
if (e !== 0 || !fs.existsSync(tmp)) await stop("making the video file failed");
fs.copyFileSync(path.join(frames, fs.readdirSync(frames).filter(f => /^\d+\.png$/.test(f)).sort()[0]), path.join(here, "cover.png"));
fs.copyFileSync(tmp, path.join(here, "final.mp4"));
say("finished"); tell();
setTimeout(() => process.exit(0), 8000);
