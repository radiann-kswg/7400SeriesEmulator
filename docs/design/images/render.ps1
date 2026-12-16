# Windows / PowerShell 7. Check the README figures against the emulator and draw drafts at twice their design size.
# The PNGs in this folder are exported from the Claude Design canvas; the drafts go to .temp/figures.
using namespace System.Drawing
param([string]$FontRoot = "$PSScriptRoot/../../../collection/third_party/fonts",
      [string]$OutDir = "$PSScriptRoot/../../../.temp/figures")
$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force $OutDir | Out-Null
$fonts = [Text.PrivateFontCollection]::new()
foreach ($name in 'x12y12pxMaruMinya','x8y12pxDenkiChip') {
    $fonts.AddFontFile((Resolve-Path "$FontRoot/$name/fonts/ttf/$name.ttf").Path)
}
$board = '#1d5437'
$panel = '#17442d'
$silk = '#f3f1e7'
$muted = '#c3d6c8'
$line = '#7fae90'
$gold = '#e3bd62'
$blue = '#8fd3e8'

function Write-Silk($x,$y,$message,$size=18,$color=$silk,[switch]$Signal,[switch]$Center) {
    $face = $fonts.Families[[int]$Signal.IsPresent]
    $font = [Font]::new($face,2*$size,[GraphicsUnit]::Pixel)
    $brush = [SolidBrush]::new([ColorTranslator]::FromHtml($color))
    $style = [StringFormat]::GenericTypographic.Clone()
    $style.Alignment = [StringAlignment]::Near
    if ($Center) { $style.Alignment = [StringAlignment]::Center }
    $style.LineAlignment = [StringAlignment]::Center
    $g.DrawString($message,$font,$brush,[PointF]::new(2*$x,2*$y),$style)
    $style.Dispose()
    $brush.Dispose()
    $font.Dispose()
}
function Add-Trace($x1,$y1,$x2,$y2,$color=$line,$weight=1) {
    $pen = [Pen]::new([ColorTranslator]::FromHtml($color),2*$weight)
    $g.DrawLine($pen,2*$x1,2*$y1,2*$x2,2*$y2)
    $pen.Dispose()
}
function Add-Panel($x,$y,$w,$h,$border=$line,$fill=$panel,$weight=1) {
    $brush = [SolidBrush]::new([ColorTranslator]::FromHtml($fill))
    $pen = [Pen]::new([ColorTranslator]::FromHtml($border),2*$weight)
    $g.FillRectangle($brush,2*$x,2*$y,2*$w,2*$h)
    $g.DrawRectangle($pen,2*$x,2*$y,2*$w,2*$h)
    $brush.Dispose()
    $pen.Dispose()
}
function Export-Board($file,$h,$title,$draw) {
    $bitmap = [Bitmap]::new(2256,2*$h)
    $g = [Graphics]::FromImage($bitmap)
    try {
        $g.Clear([ColorTranslator]::FromHtml($board))
        $g.SmoothingMode = 'AntiAlias'
        $g.TextRenderingHint = 'SingleBitPerPixelGridFit'
        $ring = [Pen]::new([ColorTranslator]::FromHtml($gold),12)
        foreach ($x in 31,1097) {
            foreach ($y in 31,($h-31)) {
                $g.FillEllipse([Brushes]::White,2*$x-24,2*$y-24,48,48)
                $g.DrawEllipse($ring,2*$x-24,2*$y-24,48,48)
            }
        }
        $ring.Dispose()
        Write-Silk 64 50 $title 24
        & $draw
        $bitmap.Save("$OutDir/$file.png",[Imaging.ImageFormat]::Png)
    } finally {
        $g.Dispose()
        $bitmap.Dispose()
    }
}

$src = "$PSScriptRoot/../../../emulator"
$run = node "$src/cli.mjs" run "$src/examples/ripple.json" | ConvertFrom-Json
$changes = $run.frames[1].changes
if ($run.status -ne 'settled' -or ($changes.net -join ',') -ne 'CLK,Q0,Q1,Q2' -or
    ($changes.delta -join ',') -ne '0,1,2,3') { throw 'Review the ripple example before redrawing.' }
Export-Board ripple 444 '３ビットカウンタ　　３から４へ、どの出力が先に変わる？' {
    Add-Panel 64 90 1000 262
    Add-Panel 898 90 166 262 $silk '#24623f' 2
    $state = $run.frames[0].values
    for ($i=0; $i -lt 5; $i++) {
        $x = 234 + 166*$i
        $label = '入力前'
        if ($i) {
            $event = $changes[$i-1]
            $state.($event.net) = $event.after
            $label = @('立ち下がり','１段目','２段目','３段目')[$i-1]
            if ($i -lt 4) { Add-Trace $x 136 $x 287 '#4f8868' }
        }
        Write-Silk ($x+83) 114 $label -Center
        $word = "$($state.Q2)$($state.Q1)$($state.Q0)"
        Write-Silk ($x+83) 320 $word 30 $(if ($i -in 0,4) {$silk} else {$gold}) -Signal -Center
        $y = 158
        foreach ($net in 'CLK','Q0','Q1','Q2') {
            $ink = if ($net -eq 'CLK') { $blue } else { $gold }
            if (!$i) { Write-Silk 90 $y $net 18 $ink -Signal }
            $level = $y+10-20*$state.$net
            if ($i -and $event.net -eq $net) { Add-Trace $x ($y*2-$level) $x $level $ink 3 }
            Add-Trace $x $level ($x+166) $level $ink 3
            $y+=36
        }
    }
    Write-Silk 90 320 'Q2 Q1 Q0' 18 $silk -Signal
    Write-Silk 64 394 '途中で全出力が０になる。３段目の出力が変わると、４に落ち着く。' 18 $muted
    Write-Silk 980 394 '整定' 18 $silk -Center
}

Export-Board emulator_map 402 '出力カードの結線を、同じ入力で２通りに確かめる' {
    Add-Panel 64 96 280 212 $silk $panel 2
    Write-Silk 88 128 '出力カード' 24
    Write-Silk 88 164 'card.json' 18 $gold -Signal
    Add-Trace 88 195 320 195
    Write-Silk 88 227 '端子と配線' 18
    Write-Silk 88 267 '入力列と期待値' 18 $blue
    foreach ($y in 144,260) {
        Add-Trace 344 ($y-6) 416 ($y-6) $gold 3
        Add-Trace 344 ($y+6) 416 ($y+6) $blue 3
        Add-Panel 416 ($y-48) 320 96
        Add-Trace 736 $y 804 $y $gold 3
    }
    Write-Silk 440 126 'ローカルで照合' 18
    Write-Silk 440 162 'Structures  /  check' 18 $gold -Signal
    Write-Silk 440 242 '外部試験を追加' 18
    Write-Silk 440 278 'Digital  /  compare' 18 $gold -Signal
    Add-Panel 804 96 260 212 $silk $panel 2
    Write-Silk 828 128 '端子の値' 24
    Write-Silk 828 170 '取り込み・保持' 18
    Write-Silk 828 210 '出力の切り離し' 18
    Write-Silk 828 250 '書き込み禁止' 18
    Write-Silk 828 286 '非同期クリア' 18
    Add-Trace 64 359 104 359 $gold 3
    Write-Silk 116 359 '結線と出力' 18 $gold
    Add-Trace 328 359 368 359 $blue 3
    Write-Silk 380 359 '試験条件' 18 $blue
    Write-Silk 592 359 '対象は各カードの論理部。遅延は測らない。' 18 $muted
}
# Use the same CLK-high checkpoints as the embedded Digital test.
$readTD4 = @'
import {pathToFileURL} from 'node:url'
const {td4}=await import(pathToFileURL(process.argv[1]))
const {rows}=td4().suite
const pc=r=>r.PC0+2*r.PC1+4*r.PC2+8*r.PC3
console.log(JSON.stringify(rows.filter(r=>r.CLK && !r.RST).map(r=>({pc:pc(r),cf:r.CF0}))))
'@
$td4 = node --input-type=module -e $readTD4 "$src/trainers.mjs" | ConvertFrom-Json
if (($td4[0,1,2,10,11,12].pc -join ',') -ne '1,2,3,11,12,14' -or
    ($td4[1,11].cf -join ',') -ne '1,0') { throw 'Review the TD4 example before redrawing.' }
Export-Board td4_branch 396 'ＴＤ４　　同じ条件分岐で、次の番地はどう変わる？' {
    foreach ($row in 0,1) {
        $i = 10*$row
        $y = 138+124*$row
        $carry = $td4[$i+1].cf
        foreach ($x in 304,704) {
            Add-Trace $x $y ($x+112) $y $blue 3
            Add-Trace ($x+100) ($y-8) ($x+112) $y $blue 3
            Add-Trace ($x+100) ($y+8) ($x+112) $y $blue 3
        }
        Add-Panel 64 ($y-50) 240 100
        Add-Panel 416 ($y-50) 288 100
        Add-Panel 816 ($y-50) 248 100 $gold $panel 2
        Write-Silk 184 ($y-20) "PC = $($td4[$i].pc)" 18 $muted -Signal -Center
        Write-Silk 184 ($y+18) @('ADD A, 1','OUT 3')[$row] 24 $silk -Signal -Center
        Write-Silk 360 ($y-24) "CF=$carry" 21 $blue -Signal -Center
        Write-Silk 560 ($y-20) "PC = $($td4[$i+1].pc)" 18 $muted -Signal -Center
        Write-Silk 560 ($y+18) @('JNC 15','JNC 14')[$row] 24 $silk -Signal -Center
        Write-Silk 940 ($y-20) @('次の番地へ','指定した番地へ')[$row] 18 $silk -Center
        Write-Silk 940 ($y+18) "PC = $($td4[$i+2].pc)" 27 $gold -Signal -Center
    }
    Write-Silk 64 354 '直前の命令が残したＣＦが０のときだけ、ＪＮＣは指定した番地に飛ぶ。' 18 $muted
}
$fonts.Dispose()
