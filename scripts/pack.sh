#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

TARGET="${1:-}"
SKIP_BUILD=false
CLEAN_RELEASE=false

print_usage() {
  cat <<'EOF'
用法: ./scripts/pack.sh <mac|win|exe|all> [选项]

目标平台:
  mac         打包 macOS (.dmg / mac-arm64)
  win | exe   打包 Windows x64 (.exe 安装包与便携版)
  all         同时打包 macOS 与 Windows x64 (仅构建一次前端资源)

选项:
  --skip-build, -s   跳过 npm run build，直接复用现有 dist/ 进行打包
  --clean, -c        打包前清理 release/ 目录
  --help, -h         显示帮助信息

示例:
  ./scripts/pack.sh mac
  ./scripts/pack.sh exe
  ./scripts/pack.sh all --clean
EOF
}

if [[ -z "$TARGET" || "$TARGET" == "-h" || "$TARGET" == "--help" ]]; then
  print_usage
  exit 0
fi

shift || true
for arg in "$@"; do
  case "$arg" in
    --skip-build|-s) SKIP_BUILD=true ;;
    --clean|-c) CLEAN_RELEASE=true ;;
    --help|-h) print_usage; exit 0 ;;
    *)
      echo "未知参数: $arg" >&2
      print_usage
      exit 1
      ;;
  esac
done

case "$TARGET" in
  mac|win|exe|all) ;;
  *)
    echo "不支持的目标平台: $TARGET (请使用 mac、win、exe 或 all)" >&2
    print_usage
    exit 1
    ;;
esac

START_TS=$(date +%s)

if [[ "$CLEAN_RELEASE" == true ]]; then
  echo "▶ 清理 release/ 目录..."
  rm -rf "$ROOT_DIR/release"
fi

if [[ "$SKIP_BUILD" == false ]]; then
  echo "▶ 构建前端资源 (npm run build)..."
  npm run build
elif [[ ! -d "$ROOT_DIR/dist" ]]; then
  echo "未找到 dist/ 目录，无法跳过前端构建，改为执行 npm run build..."
  npm run build
fi

if [[ "$TARGET" == "mac" || "$TARGET" == "all" ]]; then
  echo "▶ 开始打包 macOS 安装包..."
  npx electron-builder --mac
fi

if [[ "$TARGET" == "win" || "$TARGET" == "exe" || "$TARGET" == "all" ]]; then
  echo "▶ 开始打包 Windows (.exe) 安装包..."
  npx electron-builder --win --x64
fi

END_TS=$(date +%s)
ELAPSED=$((END_TS - START_TS))

echo ""
echo "✔ 打包完成 (耗时 ${ELAPSED}s)，产物位于 release/:"
ls -lh "$ROOT_DIR/release" | grep -E '\.(dmg|exe)$' || ls -lh "$ROOT_DIR/release"
