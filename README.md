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

## 造園業者の無料登録・マイページ

- `migrations/0002_contractors.sql` を適用したD1を `CONTRACTOR_DB` としてバインドします。
- 登録情報の取り扱いと運営者への連絡方法を確認し、公開する案内ページのHTTPS URLを `CONTRACTOR_PRIVACY_URL` に設定します。受け付けを始める環境で `CONTRACTOR_ENABLED=1` を設定します。
- 登録直後は本人・事業者確認が「確認待ち」です。運営者は登録情報をD1コンソールで確認し、登録された連絡先での確認後、対象IDの `contractors.verification` を `verified` または `rejected` に更新します。社名、担当者名、所在地、電話番号の更新時には再確認が必要になります。
- 登録情報と施工写真はログインした登録者本人のマイページから取得できます。確認書類はサイトから収集しません。

## 図鑑の個別ページ

Cloudflare Worker が `/plants`、`/plants/<和名>`、`/sitemap.xml` を HTML/XML として返します。図鑑の検索画面と個別ページは同じデータを使用します。運用ドメインを変更する場合は `catalog-pages.js` の canonical の基準URLと `robots.txt` を一緒に更新します。

## 規約の有効化

法的確認を終えた5文書にのみ版番号を付けます。検証環境で `0003_policies.sql` を業者・相談の両方のD1に適用し、`CONTRACTOR_DB` の `policy_documents` に同じ版の5文書を登録します。検証環境の Worker に `POLICY_VERSION` を設定し、フッター・文書本文・登録と相談の送信時の必須チェックおよび `policy_consents` の記録を確認します。相談のメール受付には別途、上記「お庭のお悩み無料相談」の設定が必要です。本番の版番号設定は承認済み文書の登録と検証を終えた後に行います。既存の同意記録は推定で補完しません。

## 業者の通報と掲載管理

検証用の `CONTRACTOR_DB` に `migrations/0004_moderation.sql` を適用します。`MODERATOR_SECRET` に32バイト以上の暗号学的乱数をBase64URL化した管理者キーを設定し、`MODERATION_ENABLED=1` で有効にします。通報は検索結果から受け付け、`/contractor-moderation.html` で審査します。掲載停止は検索から除外し、登録解除はログインと既存セッションも無効にします。登録解除後も既存データを保存し、削除は確定した保管・削除方針に従います。

## 造園資材・道具

検証用の `CONTRACTOR_DB` に `migrations/0005_products.sql` を適用し、`PRODUCTS_ENABLED=1` と `MODERATOR_SECRET` を設定します。商品は `/product-admin.html` で下書き、追加、編集、公開、一覧からの削除を行います。商品名から調査する際は、メーカー資料を優先し、掲載者の推薦内容と画像の利用許可を確かめ、承認済み資料から各欄を入力してください。

Amazonと楽天で発行された当サイト用リンクは各商品に設定します。参加承認・広告表示・画像の利用条件の確認を終えるまでは `AFFILIATE_APPROVED` を設定しません。商品価格は販売サイトで確認する運用です。

## 日々の顧客管理

検証用の `CONTRACTOR_DB` に `migrations/0010_customer_journal.sql` を適用し、`JOURNAL_ENABLED=1` で有効にします。本人確認済みの業者アカウントで `/customer-journal.html` を開きます。各業者のデータは契約者IDと既存のログインセッションで分離します。APIや写真を共有キャッシュに保存しません。

自動通知は既存のCronの毎時0分の実行で処理します。サイト内に通知を保存し、既存のResend設定（`CONSULTATION_MAIL_KEY` と `CONSULTATION_FROM`）から登録メールアドレスに案内を送ります。顧客名などの詳細はログイン後に表示します。配信枠は既存の通知機能と共用です。

写真はブラウザーで長辺最大1440ピクセルのJPEGに圧縮します。転送とD1保存に使うBase64文字列は1枚最大400 KB、作業1件につき最大5枚です。D1の無料プランでは1データベース最大500 MBのため、既存の業者データと合わせた使用量をCloudflareのD1メトリクスで確認します。写真付きバックアップには顧客情報が含まれ、同一記録を保持したまま未登録の記録を復元できます。

本番反映前に検証用DBとテスト業者2社でスマートフォン操作、データ再取得、収支、通知メール到達、業者間の権限分離を確認します。本番では先に同じSQLを適用し、Workerの公開バージョンで機能を有効化します。ローカルのAPI試験は `node tests/customer-journal.mjs` で実行できます。

### アクセス解析

受付管理（`/operator-admin.html`）の「アクセス解析」で、GA4の訪問ユーザー数（アクティブユーザー）、ページ閲覧数、よく見られているページ、流入元を確認できます。

1. 測定ID `G-VMW263BP5D` のGA4プロパティで、タイムゾーンを日本時間に設定します。データストリームの拡張計測機能をオフにし、管理画面の計測は行いません。
2. Google CloudでGoogle Analytics Data APIを有効にし、サービスアカウントをGA4プロパティに閲覧者として追加します。
3. Cloudflare Workerに、数値のプロパティIDを変数 `GA4_PROPERTY_ID`、サービスアカウントキーJSONをSecret `GA4_SERVICE_ACCOUNT_JSON` として設定します。JSONはリポジトリに追加しないでください。
4. 計測を開始するときはWorker変数 `GA4_COLLECTION_ENABLED` を `1` に設定します。GA4のリアルタイム画面で公開ページの閲覧を確認したあと、受付管理で集計を確認します。

公開ページを対象に、URLのクエリとフラグメントを含まない閲覧イベントを送信します。クエリやフラグメントの付いたページ、管理画面、APIは計測対象外です。
