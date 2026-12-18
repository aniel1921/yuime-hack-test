# YUIME Japan 管理画面（React）

React + Vite + React Router で作成した会員管理用の管理画面です。会員データは国内1,500件・海外300件（15の国・地域）のダミーデータです。

## 起動

```bash
npm install
npm run dev        # http://localhost:5190
npm run build      # dist/ に本番用ファイルを出力
```

## 初期設定

| 項目 | 値 |
| --- | --- |
| 管理者ID | `admin` |
| パスワード | `yuime2026!` |
| シークレットキー（個人情報の表示） | `YUIME-ADMIN-2026` |

変更する場合はダミーデータを再生成します（Git Bash）：

```bash
ADMIN_ID="admin" ADMIN_PASSWORD="新しいパスワード" SECRET_KEY="新しいキー" npm run generate
```

## 構成

```
scripts/generate.mjs      ダミー会員データの生成・暗号化
src/data/members.json     生成されたデータ（伏せ字＋暗号化済みの詳細）
src/lib/                  データ集計・ログイン・復号処理
src/components/           アイコン、レイアウト、表、モーダル
src/pages/                ログイン、ダッシュボード、会員管理、閲覧履歴
```

## ブラウザログ・保存データ

- ログイン・ログイン失敗・ログアウト・個人情報の閲覧・キー不一致を、ブラウザ名／バージョン、OS、端末、画面サイズ、言語、タイムゾーン、User-Agent とあわせて記録します（最大1,000件）。
- 以下を `localStorage` に保存し、再読み込み後も保持します。

| キー | 内容 |
| --- | --- |
| `yuime_admin:data` | 会員データ（伏せ字＋暗号化済みの詳細のみ） |
| `yuime_admin:activity_logs` | ブラウザログ |
| `yuime_admin:member_filters` | 会員一覧の検索条件・並び順・表示件数 |
| `yuime_admin_session` | ログイン状態（「ログイン状態を保持する」を選んだ場合。それ以外は sessionStorage） |

- 復号した個人情報（氏名・連絡先など）は保存しません。

## 注意

- 氏名・メールアドレス・電話番号などの詳細は AES-256-GCM で暗号化されており、正しいシークレットキーがないと表示できません。
- ログイン判定はブラウザ内で行っています。実際の会員データを扱う場合は、認証と復号をサーバー側で行ってください。
- Windows のアプリ制御で Rollup のネイティブ版がブロックされるため、`package.json` の `overrides` で WebAssembly 版（`@rollup/wasm-node`）を使用しています。
