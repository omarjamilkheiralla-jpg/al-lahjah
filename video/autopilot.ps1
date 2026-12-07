# Unlikely True autopilot (runs on your PC). Leave this window open.
# Every 10 minutes it: pulls new work from GitHub, renders every queued video (approval wait is OFF by the user's decision; see $requireApproval),
# puts final.mp4 + cover.png on a public GitHub Release (so Claude can schedule it in Buffer),
# and pushes your approvals (engine\queue.json) so Claude can see them. It never approves anything and never posts.
# One-time setup:  gh auth login   (GitHub CLI, free: winget install GitHub.cli)
$ErrorActionPreference = "Continue"
$branch = "claude/magical-cannon-9igec5"
$requireApproval = $false   # user decision 2026-12-06: "u dont need approval". Set to $true to wait for engine approvals again.
Set-Location (Split-Path -Parent $MyInvocation.MyCommand.Path)   # the video folder
$repo = (git config --get remote.origin.url) -replace '\.git$','' -replace '^.*github.com[:/]',''
while ($true) {
  Write-Host ("[{0}] checking..." -f (Get-Date -Format "HH:mm:ss"))
  git pull --no-rebase --no-edit origin $branch 2>&1 | Write-Host
  $q = Get-Content "engine\queue.json" -Raw | ConvertFrom-Json
  foreach ($v in $q.videos) {
    $dir = ($v.project -replace '/', '\')
    $ok = (-not $requireApproval) -or ($v.approved.script -and $v.approved.stills)
    $final = Join-Path $dir "final.mp4"
    # re-render request: a RERENDER file (committed by Claude) with a new stamp deletes the old video + release once
    $stamp = Join-Path $dir "RERENDER"; $done = Join-Path $dir ".rerender_done"
    if (Test-Path $stamp) {
      $want = (Get-Content $stamp -Raw).Trim(); $have = if (Test-Path $done) { (Get-Content $done -Raw).Trim() } else { "" }
      if ($want -ne $have) {
        Write-Host "RE-RENDER requested for $($v.id) ($want): removing old video and release"
        Remove-Item $final -ErrorAction SilentlyContinue
        gh release delete "video-$($v.id)" --yes --cleanup-tag 2>&1 | Write-Host
        Set-Content $done $want
      }
    }
    if ($ok -and -not (Test-Path $final) -and (Test-Path (Join-Path $dir "render.bat"))) {
      Write-Host "RENDERING $($v.id) ..."
      & (Join-Path $dir "render.bat")
    }
    if ((Test-Path $final) -and $ok) {
      $tag = "video-$($v.id)"
      gh release edit $tag --draft=false 2>$null | Out-Null   # make sure it is public (a half-finished upload leaves a draft)
      $assets = gh release view $tag --json assets --jq '[.assets[].name] | join(",")' 2>$null
      if ($LASTEXITCODE -eq 0 -and $assets -notmatch "final.mp4") {
        Write-Host "RETRY: release $tag has no final.mp4 yet, uploading it ..."
        gh release upload $tag $final (Join-Path $dir "cover.png") --clobber 2>&1 | Write-Host
        gh release edit $tag --draft=false 2>&1 | Write-Host
      }
      if ($LASTEXITCODE -ne 0 -and $null -eq $assets) {
        Write-Host "UPLOADING $($v.id) to a GitHub release ..."
        gh release create $tag $final (Join-Path $dir "cover.png") --title "$($v.id)" --notes "Rendered by autopilot. Not posted yet." 2>&1 | Write-Host
        Write-Host "PUBLIC LINK: https://github.com/$repo/releases/download/$tag/final.mp4"
      }
    }
  }
  # share your approvals with Claude
  git add engine/queue.json 2>&1 | Out-Null
  git diff --cached --quiet engine/queue.json
  if ($LASTEXITCODE -ne 0) { git commit -m "Approvals / queue update (autopilot)" 2>&1 | Out-Null; git push origin $branch 2>&1 | Write-Host }
  Start-Sleep -Seconds 600
}
