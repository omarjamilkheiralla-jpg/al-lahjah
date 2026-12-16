# Unlikely True autopilot v2 (runs on your PC, in the background, forever).
# Every 45 seconds it: checks GitHub for new work, updates itself and the project, renders every queued video,
# puts final.mp4 + cover.png on a public GitHub Release (so Claude can schedule it in Buffer).
# It never approves anything and never posts to YouTube. Log file: autopilot.log (same folder).
# You do not type anything: install-autopilot.bat (one time) makes it start by itself when you log in to Windows.
$ErrorActionPreference = "Continue"
$branch = "claude/magical-cannon-9igec5"
$requireApproval = $false   # user decision 2026-12-06: no approval wait. Set to $true to wait for engine approvals again.
$pollSeconds = 45
Set-Location (Split-Path -Parent $MyInvocation.MyCommand.Path)   # the video folder
$log = Join-Path (Get-Location) "autopilot.log"
function Log($m) {
  $line = "[{0}] {1}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss"), $m
  Write-Host $line
  try { Add-Content -Path $log -Value $line -ErrorAction Stop } catch { }
}
# only one autopilot at a time
$mutex = New-Object System.Threading.Mutex($false, "Global\UnlikelyTrueAutopilotV2")
if (-not $mutex.WaitOne(0)) { Write-Host "Autopilot is already running."; exit 0 }
$repo = (git config --get remote.origin.url) -replace '\.git$','' -replace '^.*github.com[:/]',''
$selfHash = (Get-FileHash "autopilot.ps1").Hash
$pkgHash = if (Test-Path "package.json") { (Get-FileHash "package.json").Hash } else { "" }
Log "autopilot started (repo $repo, branch $branch)"
function Sync-Repo {
  git fetch origin $branch 2>&1 | Out-Null
  $local = (git rev-parse HEAD).Trim(); $remote = (git rev-parse "origin/$branch").Trim()
  if ($local -ne $remote) {
    Log "new work on GitHub, updating..."
    git merge --no-edit -X theirs "origin/$branch" 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) {
      Log "merge problem: resetting to GitHub's version (your rendered videos are kept)"
      git merge --abort 2>&1 | Out-Null
      git reset --hard "origin/$branch" 2>&1 | Out-Null
    }
  }
}
function Send-Heartbeat($q) {
  try {
    $f = Join-Path (Get-Location) "autopilot-status.txt"
    $lines = @("time: " + (Get-Date -Format "yyyy-MM-dd HH:mm:ss zzz"), "git HEAD: " + (git rev-parse --short HEAD), "autopilot: v2")
    foreach ($v in $q.videos) {
      $d = ($v.project -replace '/', '\'); $fin = Join-Path $d "final.mp4"; $dn = Join-Path $d ".rerender_done"; $rs = Join-Path $d "RERENDER"
      $w = if (Test-Path $fin) { (Get-Item $fin).LastWriteTime.ToString("yyyy-MM-dd HH:mm:ss") } else { "none" }
      $a = if (Test-Path $dn) { (Get-Content $dn -Raw).Trim() } else { "-" }; $b = if (Test-Path $rs) { (Get-Content $rs -Raw).Trim() } else { "-" }
      $lines += ("video {0}: final.mp4 {1} | stamp wanted {2} done {3}" -f $v.id, $w, $b, $a)
    }
    $lines += "--- last log lines ---"
    if (Test-Path $log) { $lines += (Get-Content $log -Tail 12) }
    Set-Content -Path $f -Value $lines
    gh release view autopilot-status 2>$null | Out-Null
    if ($LASTEXITCODE -ne 0) { gh release create autopilot-status $f --title "autopilot status" --notes "Written by the autopilot every minute so Claude can see it is alive." 2>&1 | Out-Null }
    else { gh release upload autopilot-status $f --clobber 2>&1 | Out-Null }
  } catch { }
}

while ($true) {
  try {
    Sync-Repo
    # update myself: if autopilot.ps1 changed on GitHub, restart (autopilot.bat starts the new version)
    $newSelf = (Get-FileHash "autopilot.ps1").Hash
    if ($newSelf -ne $selfHash) { Log "autopilot.ps1 was updated, restarting myself"; $mutex.ReleaseMutex(); exit 3 }
    # new npm packages: install them
    $newPkg = if (Test-Path "package.json") { (Get-FileHash "package.json").Hash } else { "" }
    if ($newPkg -ne $pkgHash) { Log "package.json changed: npm install"; cmd /c "npm install" 2>&1 | Out-Null; $pkgHash = $newPkg }
    $q = Get-Content "engine\queue.json" -Raw | ConvertFrom-Json
    foreach ($v in $q.videos) {
      try {
        $dir = ($v.project -replace '/', '\')
        $ok = (-not $requireApproval) -or ($v.approved.script -and $v.approved.stills)
        $final = Join-Path $dir "final.mp4"
        # re-render request: a RERENDER file (committed by Claude) with a new stamp deletes the old video + release once
        $stamp = Join-Path $dir "RERENDER"; $done = Join-Path $dir ".rerender_done"
        if (Test-Path $stamp) {
          $want = (Get-Content $stamp -Raw).Trim(); $have = if (Test-Path $done) { (Get-Content $done -Raw).Trim() } else { "" }
          if ($want -ne $have) {
            Log "RE-RENDER requested for $($v.id) ($want): removing old video and release"
            Remove-Item $final -ErrorAction SilentlyContinue
            if (Test-Path $final) { Log "CANNOT DELETE the old final.mp4 for $($v.id): it is probably open in a video player. CLOSE THE PLAYER; I will try again in a minute." }
            else {
              gh release delete "video-$($v.id)" --yes --cleanup-tag 2>&1 | Out-Null
              Set-Content $done $want
            }
          }
        }
        if ($ok -and -not (Test-Path $final) -and (Test-Path (Join-Path $dir "render.bat"))) {
          Log "RENDERING $($v.id) ... (about 4-10 minutes)"
          $rlog = Join-Path $dir "render.log"
          & (Join-Path $dir "render.bat") 2>&1 | Out-File -FilePath $rlog -Encoding utf8
          if (Test-Path $final) { Log "render finished: $($v.id)" } else {
            Log "RENDER FAILED for $($v.id) (no final.mp4); will retry in a few minutes"
            $errs = (Get-Content $rlog -Tail 400 -ErrorAction SilentlyContinue) | Where-Object { $_ -match "rror|ailed|xception|rash|memory|ENOENT|Cannot|cannot" } | Select-Object -Last 8
            foreach ($e in $errs) { Log ("  render.log: " + ($e.ToString().Trim())) }
            Start-Sleep -Seconds 120 }
        }
        if ((Test-Path $final) -and $ok) {
          $tag = "video-$($v.id)"
          # does the release exist, and does it already hold final.mp4? (gh api works on every gh version)
          $rj = gh api "repos/$repo/releases/tags/$tag" 2>$null
          if ($LASTEXITCODE -ne 0 -or -not $rj) {
            Log "uploading $($v.id) to a new GitHub release ..."
            gh release create $tag $final (Join-Path $dir "cover.png") --title "$($v.id)" --notes "Rendered by autopilot. Not posted yet." 2>&1 | Out-Null
            if ($LASTEXITCODE -eq 0) { Log "PUBLIC LINK: https://github.com/$repo/releases/download/$tag/final.mp4" } else { Log "UPLOAD FAILED for $($v.id) (will retry)" }
          } else {
            $names = @((($rj | ConvertFrom-Json).assets) | ForEach-Object { $_.name })
            $isDraft = (($rj | ConvertFrom-Json).draft)
            if ($names -notcontains "final.mp4") {
              Log "uploading $($v.id) (release exists but has no video yet) ..."
              gh release upload $tag $final (Join-Path $dir "cover.png") --clobber 2>&1 | Out-Null
              if ($LASTEXITCODE -eq 0) { gh release edit $tag --draft=false 2>&1 | Out-Null; Log "PUBLIC LINK: https://github.com/$repo/releases/download/$tag/final.mp4" } else { Log "UPLOAD FAILED for $($v.id) (will retry)" }
            } elseif ($isDraft) { gh release edit $tag --draft=false 2>&1 | Out-Null }
          }
        }
      } catch { Log "problem with $($v.id): $($_.Exception.Message)" }
    }
    # share queue changes with Claude
    git add engine/queue.json 2>&1 | Out-Null
    git diff --cached --quiet engine/queue.json
    if ($LASTEXITCODE -ne 0) { git commit -m "Queue update (autopilot)" 2>&1 | Out-Null; git push origin $branch 2>&1 | Out-Null }
  } catch { Log "autopilot problem: $($_.Exception.Message)" }
  try { Send-Heartbeat $q } catch { }
  Start-Sleep -Seconds $pollSeconds
}
