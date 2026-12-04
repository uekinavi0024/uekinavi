export const machines = {
  chainsaw: 'チェーンソー', blower: 'ブロワー', trimmer: 'ヘッジトリマー', brushcutter: '草刈機・刈払機'
};

export const powers = {
  engine: 'エンジン式', battery: '充電式・バッテリー式', cord: '電源コード式'
};

export const isolation = {
  engine: 'エンジンを止めて冷まし、可動部が完全に止まったことを確認します。保守前は取扱説明書に従って点火プラグキャップを外します。',
  battery: 'スイッチを切り、可動部が止まってからバッテリーを外します。内蔵式は取扱説明書に指定された方法で誤始動を防ぎます。',
  cord: 'スイッチを切り、プラグをコンセントから抜いて可動部の停止を確認します。'
};

const zenoahModel = 'https://www.zenoah.com/jp/document-search/chainsaws/gz2700t/';
const makitaModel = 'https://www.makita.co.jp/product/files/881E19D6_DM566.pdf';
const husqvarnaBar = 'https://www.husqvarna.com/jp/learn-and-discover/how-to-maintain-a-chainsaw-guide-bar/';
const husqvarnaOil = 'https://www.husqvarna.com/jp/learn-and-discover/how-to-check-that-the-chain-lubrication-works-on-your-chainsaw/';
const stihlCare = 'https://www.stihl.co.jp/ja/advice-hint/workcare/chainsaw-tips/chainsaw-maintenance';
const maruyamaManual = 'https://www.maruyama.co.jp/instruction/pdf/242533_KC26RDVX1.pdf';
const hikokiManual = 'https://www.hikoki-powertools.jp/manual_view_domestic/pdf/C99749402_H3641DA_312.pdf';

export const makers = {
  zenoah: {name: 'ゼノア', manual: 'https://www.zenoah.com/jp/document-search/', service: 'https://www.zenoah.com/jp/support-pages/contact-us/'},
  husqvarna: {name: 'ハスクバーナ', manual: 'https://www.husqvarna.com/jp/support/', service: 'https://www.husqvarna.com/jp/learn-and-discover/press-room/shop-information/'},
  stihl: {name: 'スチール（STIHL）', manual: 'https://www.stihl.co.jp/ja/support/ownersmanual', service: 'https://www.stihl.co.jp/ja/dealers'},
  makita: {name: 'マキタ', manual: 'https://www.makita.co.jp/product/', service: 'https://www.makita.co.jp/network/'},
  hikoki: {name: '日立・HiKOKI', manual: 'https://www.hikoki-powertools.jp/manual_view_domestic/', service: 'https://www.hikoki-powertools.jp/contact/repair/'},
  kioritz: {name: '共立', manual: 'https://www.yamabiko-corp.co.jp/kioritz/support/manual/', service: 'https://www.yamabiko-corp.co.jp/kioritz/contact/form/'},
  shindaiwa: {name: '新ダイワ', manual: 'https://www.yamabiko-corp.co.jp/shindaiwa/support/manual/', service: 'https://www.yamabiko-corp.co.jp/shindaiwa/contact/form/'},
  maruyama: {name: '丸山製作所', manual: 'https://www.maruyama.co.jp/instruction/verify.html', service: 'https://www.maruyama.co.jp/contact/contact_products.html'},
  other: {name: 'その他'},
  unknown: {name: 'メーカー不明'}
};

export const models = [
  {name: 'GZ2700T', machine: 'chainsaw', maker: 'zenoah', power: 'engine', manual: zenoahModel},
  {name: 'MUB184D', machine: 'blower', maker: 'makita', power: 'battery', manual: makitaModel},
  {name: 'H3641DA', machine: 'trimmer', maker: 'hikoki', power: 'battery', manual: hikokiManual},
  {name: 'KC26RDVX1', machine: 'brushcutter', maker: 'maruyama', power: 'engine', manual: maruyamaManual}
];

const cutters = ['chainsaw', 'trimmer', 'brushcutter'];
const electric = ['battery', 'cord'];

export const symptoms = [
  {
    id: 'no-start', name: 'エンジンがかからない', powers: ['engine'],
    cause: '燃料切れ・劣化、停止スイッチの位置、冷間時と暖機後の始動手順の違いが候補です。',
    check: '冷えた状態で燃料残量と燃料の規格を確認し、取扱説明書で停止スイッチやチョークの位置を確認します。',
    action: '安全な場所で説明書の始動手順を確認します。燃料臭が強いとき、漏れがあるとき、始動ロープに異常な抵抗があるときは使用を中止します。',
    care: '説明書に従って指定燃料を用意し、外から確認できるスイッチの位置を点検します。',
    parts: '指定燃料、燃料用の適合容器。',
    service: '正しい手順でも始動しない、スイッチが動かない、ロープが戻らないときは販売店に依頼します。',
    prevention: '燃料の調製日を記録し、長期保管前の燃料の扱いは説明書に従います。',
    links: [['丸山製作所 刈払機の取扱説明書（点検・故障診断）', maruyamaManual]]
  },
  {
    id: 'stalls', name: 'エンジンがすぐ止まる', powers: ['engine'],
    cause: '暖機後もチョークが始動位置のまま、燃料が少ない、または燃料供給に不調がある可能性があります。',
    check: '始動直後か、暖まってからかを記録。燃料残量と、説明書で指定されたチョーク操作を確認します。',
    action: '作業を中断し、再始動の繰り返しを避けます。漏れや異臭があれば点検に出します。',
    care: '燃料の種類と保管期間を確認します。フィルターの点検は説明書が認める範囲で行います。',
    parts: '指定燃料、説明書に指定がある交換用フィルター。',
    service: '適切な燃料と操作で同じ症状が出る場合は、燃料系統の点検を販売店に依頼します。',
    prevention: '使う機種ごとに指定燃料を分けて管理し、長期保管後は使用前点検を行います。',
    links: [['丸山製作所 刈払機の取扱説明書', maruyamaManual]]
  },
  {
    id: 'stalls-on-throttle', name: 'アクセルを握ると止まる', powers: ['engine'],
    cause: '吸気や燃料供給の不調、作業負荷が大きすぎる可能性があります。',
    check: '止まる直前が無負荷か作業中かを記録し、冷却・遮断後に吸気部や刃・吹出口の外観を確認します。',
    action: '作業を中断し、刃や吸気部に異物がないか目で確認します。',
    care: '説明書に記載された方法で外側の汚れを除きます。燃料系の調整は修理店へ依頼します。',
    parts: '柔らかいブラシ、指定の交換フィルター（必要時）。',
    service: '無負荷でも止まる、または外から見える異常を除いても再発するときは点検に出します。',
    prevention: '草や切りくずが多い現場では作業後に吸気部を清掃します。',
    links: [['ゼノア チェンソーの説明書と部品表', zenoahModel]]
  },
  {
    id: 'poor-acceleration', name: '吹け上がりが悪い', powers: ['engine'],
    cause: 'エアフィルターの汚れ、燃料の状態、燃料系統の不調が考えられます。',
    check: '説明書に従い、冷却後に燃料の種類とエアフィルターの汚れを確認します。',
    action: '回転が上がりにくい状態で負荷をかけ続けず、機械を停止して点検します。',
    care: 'エアフィルターは機種指定の方法で清掃または交換します。キャブレター調整は販売店に依頼します。',
    parts: '指定のエアフィルター、説明書指定の清掃用品。',
    service: '燃料とフィルターを確認しても失速する場合や、過熱・異音を伴う場合は点検に出します。',
    prevention: '粉じんの多い現場の後はエアフィルターを点検し、交換部品は機種の部品表で照合します。',
    links: [['ゼノア GZ2700Tの公式説明書・部品表', zenoahModel]]
  },
  {
    id: 'rough-idle', name: 'アイドリングが安定しない', powers: ['engine'],
    cause: '燃料の劣化や吸気部の汚れ、燃料系の不調などが候補です。',
    check: '停止後に燃料と外観を確認し、発生時の温度や作業時間、刃が回ったかをメモします。',
    action: 'アイドリングでチェンや刃が動いた場合は直ちに使用を中止します。',
    care: '指定された日常点検と清掃を行います。クラッチやキャブレターの整備は依頼します。',
    parts: '指定燃料、必要に応じて指定のフィルター。',
    service: '回転が勝手に上がる、刃が動く、失速を繰り返すときは販売店に依頼します。',
    prevention: '使用前にスロットルや停止スイッチの状態を説明書に従って点検します。',
    links: [['丸山製作所 刈払機の取扱説明書', maruyamaManual]]
  },
  {
    id: 'fuel-leak', name: '燃料漏れがある', powers: ['engine'], stop: true,
    cause: 'キャップの密閉不良、パッキン・タンク・燃料管の損傷などが考えられます。',
    check: '冷却後に外から濡れた箇所を確認し、漏れ始めた時点を記録します。',
    action: 'エンジンを停止して再始動を避け、火気や火花を近づけず周囲に知らせます。',
    care: '点検は外観確認まで。燃料漏れが疑われる機械は販売店へ連絡して扱いを確認します。',
    parts: '交換候補は機種指定のキャップ・パッキン・燃料系部品。部品の特定は販売店へ。',
    service: '漏れや燃料臭が残る場合は使用を中止し、修理を依頼します。',
    prevention: '給油の前後にキャップ周辺を確認し、経年のひび割れや変形を点検します。',
    links: [['丸山製作所 刈払機の取扱説明書', maruyamaManual]]
  },
  {
    id: 'vibration', name: '異音・異常な振動がある', stop: true,
    cause: '刃やファンの破損、取付部の緩み、異物の巻き込みなどが候補です。',
    check: '動力を遮断し、完全停止後に目視で割れ・曲がり・緩み・異物を確認します。',
    action: '作業を中止します。衝突後は振動が収まったように見えても点検を優先します。',
    care: '外側の点検まで行い、軸やファンに異常が疑われる場合は修理を依頼します。',
    parts: '機種指定の刃・固定部品。ファンやベアリングの選定は販売店へ。',
    service: '割れ、曲がり、内部からの異音、原因が分からない振動は修理に出します。',
    prevention: '作業前に刃や固定部の外観を点検し、石や硬い異物のある作業範囲を確認します。',
    links: [['丸山製作所 点検・整備の注意事項', maruyamaManual], ['マキタ MUB184D取扱説明書', makitaModel]]
  },
  {
    id: 'no-oil', name: 'チェーンオイルが出ない', machines: ['chainsaw'], stop: true,
    cause: 'オイル不足、ガイドバーの溝や給油孔の詰まり、給油系の不良が候補です。',
    check: '停止・遮断後、タンク残量とバー周辺の木くずを確認します。燃料タンクとオイルタンクの表示を区別します。',
    action: '切断を中止します。潤滑の確認が済むまで切断を再開しません。',
    care: '指定のチェーンオイルを補充します。ガイドバーの溝・給油孔は説明書の手順で清掃できる場合に点検します。',
    parts: '指定チェーンオイル、機種指定の清掃具、耐切創手袋。',
    service: '補充や説明書に沿った清掃で改善しない、バーが焼けて変色している場合は販売店へ。',
    prevention: '使用前に油量と給油状態、作業後にバー周辺の木くずを点検します。',
    links: [['ハスクバーナ ガイドバーの手入れ', husqvarnaBar], ['ハスクバーナ 潤滑確認の公式解説・動画', husqvarnaOil]]
  },
  {
    id: 'cutter-stuck', name: 'チェーンや刃が動かない', machines: cutters,
    cause: '枝・草の噛み込み、機種に備わるロックやチェーンブレーキ、駆動部の不調が候補です。',
    check: '遮断後に刃の周囲を目視します。チェーンソーはブレーキの位置を説明書と照合します。',
    action: 'いったん作業を中断します。挟まった枝に張力がかかっているときは、刃や枝を動かさず作業を中止します。',
    care: '取扱説明書が認める外部清掃と点検まで。刃をこじる作業や動力をかけたままの除去は危険です。',
    parts: '機種指定の清掃具、耐切創手袋。',
    service: '刃が曲がった、外観に異常がなくても駆動しない、安全装置の操作に異常がある場合は修理へ。',
    prevention: '適した枝径や作業負荷の範囲を守り、作業後に刃周辺を清掃します。',
    links: [['HiKOKI ヘッジトリマー H3641DAの取扱説明書', hikokiManual], ['STIHL チェンソーのメンテナンス', stihlCare]]
  },
  {
    id: 'dull', name: '切れ味が悪い', machines: cutters,
    cause: '刃先の摩耗や損傷、樹液の付着、刃と作業対象の不適合が候補です。',
    check: '遮断後に刃先を目視で点検します。チェーンソーは粉状の切りくずや、押し付けないと切れない状態も手掛かりです。',
    action: '力を加えて切り続けず、刃の状態を確認します。',
    care: '刃の清掃や交換は説明書に従います。チェーンの目立ては型式と指定ヤスリが分かり、手順を確認できる場合に行います。',
    parts: '指定の替刃。ソーチェンは機種に合う仕様のもの。目立て用の指定ヤスリ、耐切創手袋。',
    service: '刃に欠けや曲がりがある、刃の規格や取付方法が確認できない場合は販売店へ。',
    prevention: '刃を地面や石に触れさせず、使用後は樹液や木くずを除去します。',
    links: [['ハスクバーナ日本公式 YouTube・チェンの目立て', 'https://www.youtube.com/watch?v=JmTkm61fiQE'], ['STIHL チェンソーのお手入れ', stihlCare]]
  },
  {
    id: 'weak-air', name: '風量が弱い', machines: ['blower'],
    cause: '吸入口の汚れ、ノズルの取付不良、回転設定や動力の不足が候補です。',
    check: '動力を遮断して吸入口とノズルを外側から確認します。',
    action: '風量低下と一緒に異音や異臭が出た場合は使用を中止します。',
    care: '取扱説明書に従い吸入口の外側の汚れを取り、ノズルの取り付けを確認します。',
    parts: '柔らかい布、必要なら機種指定のノズル。',
    service: 'ファンの割れ・接触音、外部清掃後も改善しない場合は点検に出します。',
    prevention: '落葉や粉じんの多い作業のあとに吸入口を点検します。',
    links: [['マキタ MUB184Dの吸入口のお手入れ（37ページ）', makitaModel + '#page=37']]
  },
  {
    id: 'battery-dead', name: 'バッテリーを装着しても動かない', powers: ['battery'],
    cause: '残量不足、装着不足、温度上昇や過負荷による保護機能が候補です。',
    check: '型番に適合する電池か、残量表示・警告灯・装着状態を説明書と照合します。',
    action: 'スイッチを切って動作が止まったことを確認し、説明書に従って保護表示に対処します。高温時は冷えるまで待ちます。',
    care: '電池が冷え、変形や端子損傷がなければ、説明書の手順で適合電池の充電と装着を確認します。',
    parts: 'メーカー指定の適合電池・充電器。',
    service: '適合する充電済み電池でも動かない、警告が繰り返し出る、電池に変形や異臭がある場合は相談します。',
    prevention: '適合電池を使用し、保管・充電の温度条件を守ります。',
    links: [['マキタ MUB184Dの保護表示の説明（23ページ）', makitaModel + '#page=23']]
  },
  {
    id: 'no-charge', name: '充電できない', powers: ['battery'],
    cause: '電池が高温または低温、充電器の型式が非対応、電源や電池・充電器の異常が候補です。',
    check: '充電器の表示ランプを説明書と照合し、適合機種と電源プラグの外観を確認します。',
    action: '電池や充電器に異臭、変形、発熱があれば使用を中止します。通常の温度待機表示は説明書に従います。',
    care: '適合する電池と充電器の組み合わせを確認します。電池や充電器の内部点検は販売店へ。',
    parts: '指定充電器、指定バッテリー。',
    service: '待機後も故障表示が続く、電池のケースに割れや膨らみがある場合は販売店に相談します。',
    prevention: '水濡れ・衝撃・高温を避け、説明書に従って保管します。',
    links: [['マキタ MUB184Dの電池・充電に関する注意事項', makitaModel]]
  },
  {
    id: 'cord-dead', name: 'コードを接続しても動かない', powers: ['cord'],
    cause: '電源供給や延長コードの不具合、スイッチの異常が候補です。',
    check: '電源を切り、プラグ・コード・延長コードの外観を確認します。',
    action: '被覆の破れ、焦げ跡、濡れた接続部があれば使用を中止します。濡れたプラグには触れないでください。',
    care: '機種の指定に合う電源と延長コードか確認します。コードやプラグの補修は修理窓口へ。',
    parts: '機種指定の条件に適合する延長コード。',
    service: '遮断器が繰り返し作動する、コードが発熱する、電源を確認しても動かない場合は点検へ。',
    prevention: '使用前にコードを点検し、刃や車両の通り道から離して配線します。',
    links: [['HiKOKI 取扱説明書検索', 'https://www.hikoki-powertools.jp/manual_view_domestic/']]
  },
  {
    id: 'electric-stop', name: '作業中に止まる・本体が熱い', powers: electric,
    cause: '過負荷、冷却部の汚れ、機種の保護機能の作動が候補です。',
    check: '停止・遮断後、作業負荷、吸排気部の外観、表示灯の状態を記録します。',
    action: '負荷を取り除き、説明書が指定する方法で冷まします。焦げ臭い場合は使用を中止します。',
    care: '冷却後、説明書に従って吸排気部の外側を清掃します。',
    parts: '柔らかい布またはブラシ。',
    service: '停止が繰り返される、ケースが変形した、異臭や煙が出た場合は再使用せず修理へ。',
    prevention: '吸排気部を塞がず、機種が定める負荷・使用条件を守ります。',
    links: [['マキタ MUB184Dの取扱説明書', makitaModel]]
  },
  {
    id: 'safety', name: '停止スイッチ・安全装置が効かない', stop: true,
    cause: 'スイッチやロック部の破損、機構の不調などが疑われます。',
    check: '完全停止後に、外から見える破損や変形を確認します。',
    action: '機種指定の安全停止手順に従い、使用を中止します。動作中の刃や高温部には触れないでください。',
    care: '外観と機種名を記録します。スイッチ、ブレーキ、ロックの修理は販売店に依頼します。',
    parts: '機種指定の安全装置。選定と交換は修理窓口へ。',
    service: '不具合が一度でも出たら使用を中止し、点検を依頼します。',
    prevention: '使用前に取扱説明書の安全装置点検を行い、異常は整備記録に残します。',
    links: [['STIHL チェンソーのメンテナンス', stihlCare], ['丸山製作所 刈払機の取扱説明書', maruyamaManual]]
  },
  {
    id: 'blade-no-drive', name: 'エンジンは回るがトリマーの刃が動かない', machines: ['trimmer'], powers: ['engine'],
    cause: '枝の噛み込み、刃の変形、クラッチやギヤなど動力伝達部の不良が候補です。',
    check: '停止・遮断後、枝の有無と刃の曲がりを外から確認します。直前に硬い枝や障害物に当たったかを記録します。',
    action: '空ぶかしをせず停止します。枝が張った状態で挟まった場合は現場で無理に外さず作業を中止します。',
    care: '説明書に指定された刃の外部清掃と点検まで行います。ギヤケース・クラッチの点検は販売店へ。',
    parts: '機種指定の刃の清掃用品と手袋。替刃の適合は型番で確認します。',
    service: '異物が見当たらない、刃が変形した、金属音がする場合は点検に出します。',
    prevention: '枝径の上限を守り、作業の後は樹液や葉を落として説明書に従い刃を手入れします。',
    links: [['新ダイワ 取扱説明書検索', 'https://www.yamabiko-corp.co.jp/shindaiwa/support/manual/']]
  }
];

export const articles = [
  {slug: 'chainsaw/engine-wont-start', machine: 'chainsaw', power: 'engine', symptom: 'no-start',
    title: 'チェーンソーのエンジンがかからないとき',
    note: '燃料タンクとチェーンオイルのタンクを区別し、型番の説明書で使う燃料と冷間・暖機後それぞれの始動手順、チェーンブレーキの指定を確認します。始動に失敗した回数と、燃料を入れ替えた時期を販売店へ伝えると状況を説明しやすくなります。'},
  {slug: 'chainsaw/zenoah/poor-acceleration', machine: 'chainsaw', maker: 'zenoah', power: 'engine', symptom: 'poor-acceleration',
    title: 'ゼノアのチェーンソーが吹け上がらないとき',
    note: 'GZ2700Tは公式機種ページで説明書と部品表を照合できます。燃料の種類を変えた直後に症状が出たか、無負荷でも回転が上がりにくいかを控え、フィルターは手元の機種の説明書に沿って点検してください。燃料系や回転数の調整は販売店に相談してください。'},
  {slug: 'chainsaw/husqvarna/no-chain-oil', machine: 'chainsaw', maker: 'husqvarna', symptom: 'no-oil',
    title: 'ハスクバーナのチェーンオイルが出ないとき',
    note: '公式ガイドバー解説では、バーの溝と給油孔が点検箇所です。清掃前に機種別説明書でガイドバーの着脱範囲を確認してください。清掃・補充後の潤滑の確認は、公式動画と機種の説明書が定める安全条件で行います。'},
  {slug: 'blower/makita/wont-start', machine: 'blower', maker: 'makita', power: 'battery', symptom: 'battery-dead',
    title: 'マキタの充電式ブロワーが動かないとき',
    note: 'MUB184Dでは装着部の赤い表示が見えていると差し込み不足です。23ページで表示灯の意味を照合し、黄色が頻繁に点滅するときはマキタまたは販売店に点検を依頼してください。別機種は表示の意味や適合電池をその機種の説明書で確認します。'},
  {slug: 'brushcutter/engine-stalls', machine: 'brushcutter', power: 'engine', symptom: 'stalls',
    title: '草刈機のエンジンがすぐ止まるとき',
    note: '始動直後に止まるのか、草に刃を入れたときだけ止まるのかを記録します。作業中だけ止まるときは、遮断後に刈刃やヘッド周辺の草の巻き付きを目で確認してください。アイドリングで刈刃が動く場合は使用を中止します。'},
  {slug: 'trimmer/engine-blade-stuck', machine: 'trimmer', power: 'engine', symptom: 'blade-no-drive',
    title: 'エンジントリマーの刃が動かないとき',
    note: '枝を噛んだ直後の停止と、枝に当てる前から刃が動かない症状を区別して記録します。トリマーはエンジン音だけで刃が動く状態か判断できないため、停止・遮断したうえで刃の外観を確認してください。'}
];

export function applicableSymptoms(machine, maker, power) {
  return symptoms.filter(item => (!item.machines || item.machines.includes(machine)) &&
    (!item.powers || item.powers.includes(power))).sort((first, second) => {
      const priority = item => Number(articles.some(article => article.symptom === item.id &&
        article.machine === machine && article.maker === maker && (!article.power || article.power === power)));
      return priority(second) - priority(first);
    });
}
