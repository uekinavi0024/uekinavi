export const productCategories = [
  '剪定ばさみ', '植木ばさみ', '剪定ノコギリ', 'チェーンソー', '草刈機', 'ヘッジトリマー',
  'ブロワー', '脚立・三脚', '肥料・培養土', '園芸用薬剤', '防草シート', '人工芝',
  '造園・外構資材', '作業服・安全用品', 'その他の造園道具'
];
export const productAudiences = ['プロ向け', '一般家庭向け', 'プロ・一般家庭向け'];

// Manufacturer and retailer references for the initial catalog.
export const starterProducts = [
  ['岡恒 剪定鋏 200mm', '岡恒', 'No.103', '剪定ばさみ', 'プロ・一般家庭向け',
    '全長200mm、重量230gの箱入りモデル。庭木の小枝や伸びた枝先を切り戻すときに使います。',
    '庭木の枝を一本ずつ選んで整えるときに。握り幅が手に合うかを確認し、硬い枝や刃の間に収まりにくい枝には剪定ノコギリを使い分けます。',
    'https://www.fujiwarasangyo-markeweb2.com/DispDetail.do?itemID=t000100000430&volumeName=00017',
    'https://product.rakuten.co.jp/product/-/d67ce126d819897bd0d433909c18705d/'],
  ['アルス 植木鋏', 'アルスコーポレーション', 'U-600', '植木ばさみ', 'プロ・一般家庭向け',
    '植木の細枝や葉を整えるときに使う植木ばさみです。',
    '枝先の向きを見ながら、シルエットを細かく整えたいときに。剪定ばさみと用途を分けると選びやすくなります。',
    'https://ars-edge.co.jp/product/u-600/'],
  ['シルキー ゴムボーイ 万能目 210mm 本体', 'ユーエム工業', '121-21', '剪定ノコギリ', 'プロ・一般家庭向け',
    '210mmの折込式ノコギリです。折りたたんで道具箱に収められます。',
    'はさみで切りにくい枝を整理する作業に。注文時は210mmの本体か替刃だけかを確認します。',
    'https://netshop.silky.jp/view/item/000000000334'],
  ['ザバーン 防草シート 240G', 'グリーンフィールド', '240G', '防草シート', 'プロ・一般家庭向け',
    '砂利敷きの下などに施工する防草シートです。必要な面積に合わせて幅と長さを選びます。',
    '敷く面積に加えて、継ぎ目の重なりと端部の処理を見込み、固定ピンや継ぎ目用テープも合わせて確認します。',
    'https://nafco-online.com/products/detail.php?product_id=22099327'],
  ['ガーデンエッジ 10×100 ブラウン', 'タカショー', '10×100 ブラウン', '造園・外構資材', '一般家庭向け',
    '花壇や植え込みの縁を区切るガーデンエッジです。',
    '花壇の縁がどれくらい長いかを測り、直線と曲線に分けて必要本数を見積もると選びやすくなります。',
    'https://homeuse.product.takasho.co.jp/shop/g/g57986000/'],
  ['マグァンプK 中粒', 'ハイポネックスジャパン', '中粒', '肥料・培養土', '一般家庭向け',
    '植え付けや植え替えの際に土へ混ぜて使う元肥です。',
    '鉢や花壇を植え替えるときに。鉢の大きさと植物に応じた使用量を、製品ごとの表示で確認します。',
    'https://www.hyponex.co.jp/products/products-633/'],
  ['タカギ コンパクトメタルノズル', 'タカギ', 'QG1583', 'その他の造園道具', '一般家庭向け',
    '対応する細めのホースにつなぐ屋外散水用ノズルです。対応ホース内径は7.5〜9mmです。',
    '鉢植えや花壇への水やりに。購入前に、手持ちのホースの内径と接続方式を確認します。',
    'https://global.takagi.co.jp/products/nozzle/qg1583/'],
  ['岡恒 剪定鋏 180mm', '岡恒', '180mm', '剪定ばさみ', 'プロ・一般家庭向け',
    '全長180mmの日本製剪定ばさみ。庭木の小枝や花枝を切る作業に使います。',
    '購入前に、握りやすさと切りたい枝の太さを確認してください。',
    'https://item.rakuten.co.jp/sugiyama/449191/'],
].map(([name, maker, model, category, audience, features, recommendation, source, rakutenProductPage], index) => ({
  id: '27db60a0-6720-478f-bf2f-' + String(index + 1).padStart(12, '0'),
  name, maker, model, category, audience, features, recommendation, source, published: true,
  ...(rakutenProductPage && {rakutenProductPage}),
}));
