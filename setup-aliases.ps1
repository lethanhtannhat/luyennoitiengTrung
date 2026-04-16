# setup-aliases.ps1
# Script này giúp bạn cài đặt các lệnh tắt của gstack vào phiên làm việc PowerShell hiện tại.

$GSTACK_BIN = Join-Path $PSScriptRoot ".claude\skills\gstack\bin"

if (Test-Path $GSTACK_BIN) {
    # Thêm bin vào PATH cho phiên làm việc hiện tại
    $env:PATH = "$GSTACK_BIN;" + $env:PATH
    Write-Host "✅ Đã thêm gstack bin vào PATH." -ForegroundColor Green
    
    # Tạo các alias/functions hữu ích (Ví dụ)
    function gstack-setup { & (Join-Path $PSScriptRoot ".claude\skills\gstack\setup") @args }
    function gstack-review { & (Join-Path $GSTACK_BIN "gstack-repo-mode") --review @args }
    
    Write-Host "🚀 Bạn có thể sử dụng các lệnh gstack-* ngay bây giờ." -ForegroundColor Cyan
    Write-Host "💡 Lưu ý: Để các lệnh này có hiệu lực vĩnh viễn, hãy thêm dòng sau vào file `$PROFILE` của bạn:" -ForegroundColor Yellow
    Write-Host "   . `"$PSScriptRoot\setup-aliases.ps1`"" -ForegroundColor Gray
} else {
    Write-Error "❌ Không tìm thấy thư mục gstack bin tại $GSTACK_BIN"
}
