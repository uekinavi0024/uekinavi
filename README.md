# uekinavi
植木ナビ公式サイト

## お庭のお悩み無料相談

Cloudflare Workersの既存プロジェクトに追加した受付機能です。設定がそろうまでホームの入口は非表示で、受付APIは無効です。

- 検証用のD1データベースを作成し、`migrations/0001_consultations.sql` を適用して `GARDEN_DB` としてバインドします。本番用とは分けます。
- Secretに `CONSULTATION_SECRET`（32バイト以上の暗号学的乱数をBase64URL化した管理者キー）、`CONSULTATION_MAIL_KEY`（メール配信用APIキー）を設定します。送信元 `CONSULTATION_FROM` と通知先 `CONSULTATION_OPERATOR` を設定します。現在の配信先実装はResendです。
- Cloudflareの既存WorkerにCron Trigger（例 `*/5 * * * *`）を設定します。送信は保存直後にも試み、失敗時は最大23時間再試行します。管理画面ではメールAPIの受付結果を確認できます。配信サービス側でバウンスを監視してください。
- 運営者の連絡先、保管期間、削除依頼窓口を含む利用規約とプライバシーポリシーを確定します。D1からの復元手順を検証し、保管期間に従って保護されたバックアップと削除運用を設定します。
- 検証環境で `CONSULTATION_ENABLED=1` にして、写真添付とメール送受信を確認します。運営者は `/consultation.html#admin` で管理者キーを入力します。Q&Aは同意済み相談から公開用テキストを別途作成し、個人を特定できる情報を除いてから掲載します。
- 本番用の設定と動作確認が完了した時点で、本番の `CONSULTATION_ENABLED=1` を設定します。

HTTP処理、DB制約、メール異常系のローカルテストは `node tests/consultation.mjs`（Node.js 24）で実行できます。メールのテストは模擬応答を使います。
