export const machines = {
  chainsaw: 'チェーンソー', blower: 'ブロワー', trimmer: 'ヘッジトリマー', brushcutter: '草刈機・刈払機',
  mower: '芝刈機', sprayer: '動力噴霧器', 'battery-tools': 'バッテリー式造園機械'
};

export const machinePowers = {'battery-tools': ['battery'], sprayer: ['engine', 'battery', 'cord']};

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
const hikokiManual = 'https://www.hikoki-powertools.jp/manual_view_domestic/pdf/C99724104_CH3656DA_312.pdf';

export const makers = {
  zenoah: {name: 'ゼノア', manual: 'https://www.zenoah.com/jp/document-search/', service: 'https://www.zenoah.com/jp/support-pages/contact-us/'},
  husqvarna: {name: 'ハスクバーナ', manual: 'https://www.husqvarna.com/jp/support/', service: 'https://www.husqvarna.com/jp/learn-and-discover/press-room/shop-information/'},
  stihl: {name: 'スチール（STIHL）', manual: 'https://www.stihl.co.jp/ja/support/ownersmanual', service: 'https://www.stihl.co.jp/ja/dealers'},
  makita: {name: 'マキタ', manual: 'https://www.makita.co.jp/product/', service: 'https://www.makita.co.jp/network/'},
  hikoki: {name: '日立・HiKOKI', manual: 'https://www.hikoki-powertools.jp/manual_view_domestic/', service: 'https://www.hikoki-powertools.jp/contact/repair/'},
  kioritz: {name: '共立', manual: 'https://www.yamabiko-corp.co.jp/kioritz/support/manual/', service: 'https://www.yamabiko-corp.co.jp/kioritz/contact/form/'},
  shindaiwa: {name: '新ダイワ', manual: 'https://www.yamabiko-corp.co.jp/shindaiwa/support/manual/', service: 'https://www.yamabiko-corp.co.jp/shindaiwa/contact/form/'},
  maruyama: {name: '丸山製作所', manual: 'https://www.maruyama.co.jp/instruction/verify.html', service: 'https://www.maruyama.co.jp/contact/contact_products.html'},
  honda: {name: 'ホンダ', manual: 'https://www.honda.co.jp/customer/power/general-maintenance/faq/qa001/', service: 'https://www.honda.co.jp/customer/power/'},
  other: {name: 'その他'},
  unknown: {name: 'メーカー不明'}
};

export const models = [
  {name: 'GZ2800T', machine: 'chainsaw', maker: 'zenoah', power: 'engine', manual: zenoahModel},
  {name: 'HRG466XB', machine: 'mower', maker: 'honda', power: 'battery', manual: 'https://cf.hondappsv.com/files/OM/OM001614JPN/html/04-02.html'},
  {name: 'WJR2525', machine: 'sprayer', maker: 'honda', power: 'engine', manual: 'https://cf.hondappsv.com/files/OM/OM001135THA/4MYH3M100_web.pdf'},
  {name: 'GZ2700T', machine: 'chainsaw', maker: 'zenoah', power: 'engine', manual: zenoahModel},
  {name: 'MUB184D', machine: 'blower', maker: 'makita', power: 'battery', manual: makitaModel},
  {name: 'CH3656DA', machine: 'trimmer', maker: 'hikoki', power: 'battery', manual: hikokiManual},
  {name: 'KC26RDVX1', machine: 'brushcutter', maker: 'maruyama', power: 'engine', manual: maruyamaManual}
];

const cutters = ['chainsaw', 'trimmer', 'brushcutter', 'mower'];
const electric = ['battery', 'cord'];

export const symptoms = [
  {id:'starter-stuck', name:'スターターが引けない・戻らない', powers:['engine'],
    parts:'外観点検のみ。', prevention:'ロープのほつれや戻りを始動前に点検します。',
    links:[['ゼノアの機種別取扱説明書', zenoahModel]]},
  {id:'no-spray', name:'噴霧できない・圧力が弱い', machines:['sprayer'],
    parts:'指定の保護具。交換時は適合ホース・ノズル。', prevention:'使った薬剤と機種の指定に従い、使用後に洗浄します。',
    links:[['Honda WJR2525の取扱説明書（英語）','https://cf.hondappsv.com/files/OM/OM001135THA/4MYH3M100_web.pdf']]},

  {
    id: 'no-start', name: 'エンジンがかからない', powers: ['engine'],
    parts: '指定燃料、燃料用の適合容器。',
    prevention: '燃料の調製日を記録し、長期保管前の燃料の扱いは説明書に従います。',
    links: [['丸山製作所 刈払機の取扱説明書（点検・故障診断）', maruyamaManual]]
  },
  {
    id: 'stalls', name: 'エンジンがすぐ止まる', powers: ['engine'],
    parts: '指定燃料、説明書に指定がある交換用フィルター。',
    prevention: '使う機種ごとに指定燃料を分けて管理し、長期保管後は使用前点検を行います。',
    links: [['丸山製作所 刈払機の取扱説明書', maruyamaManual]]
  },
  {
    id: 'stalls-on-throttle', name: 'アクセルを握ると止まる', powers: ['engine'],
    parts: '柔らかいブラシ、指定の交換フィルター（必要時）。',
    prevention: '草や切りくずが多い現場では作業後に吸気部を清掃します。',
    links: [['ゼノア チェンソーの説明書と部品表', zenoahModel]]
  },
  {
    id: 'poor-acceleration', name: '吹け上がりが悪い', powers: ['engine'],
    parts: '指定のエアフィルター、説明書指定の清掃用品。',
    prevention: '粉じんの多い現場の後はエアフィルターを点検し、交換部品は機種の部品表で照合します。',
    links: [['ゼノア GZ2700Tの公式説明書・部品表', zenoahModel]]
  },
  {
    id: 'rough-idle', name: 'アイドリングが安定しない', powers: ['engine'],
    parts: '指定燃料、必要に応じて指定のフィルター。',
    prevention: '使用前にスロットルや停止スイッチの状態を説明書に従って点検します。',
    links: [['丸山製作所 刈払機の取扱説明書', maruyamaManual]]
  },
  {
    id: 'fuel-leak', name: '燃料漏れがある', powers: ['engine'], stop: true,
    parts: '交換候補は機種指定のキャップ・パッキン・燃料系部品。部品の特定は販売店へ。',
    prevention: '給油の前後にキャップ周辺を確認し、経年のひび割れや変形を点検します。',
    links: [['丸山製作所 刈払機の取扱説明書', maruyamaManual]]
  },
  {
    id: 'vibration', name: '異音・異常な振動がある', stop: true,
    parts: '機種指定の刃・固定部品。ファンやベアリングの選定は販売店へ。',
    prevention: '作業前に刃や固定部の外観を点検し、石や硬い異物のある作業範囲を確認します。',
    links: [['丸山製作所 点検・整備の注意事項', maruyamaManual], ['マキタ MUB184D取扱説明書', makitaModel]]
  },
  {
    id: 'no-oil', name: 'チェーンオイルが出ない', machines: ['chainsaw'], stop: true,
    parts: '指定チェーンオイル、機種指定の清掃具、耐切創手袋。',
    prevention: '使用前に油量と給油状態、作業後にバー周辺の木くずを点検します。',
    links: [['ハスクバーナ ガイドバーの手入れ', husqvarnaBar], ['ハスクバーナ 潤滑確認の公式解説・動画', husqvarnaOil]]
  },
  {
    id: 'cutter-stuck', name: 'チェーンや刃が動かない', machines: cutters,
    parts: '機種指定の清掃具、耐切創手袋。',
    prevention: '適した枝径や作業負荷の範囲を守り、作業後に刃周辺を清掃します。',
    links: [['HiKOKI ヘッジトリマー CH3656DAの取扱説明書', hikokiManual], ['STIHL チェンソーのメンテナンス', stihlCare]]
  },
  {
    id: 'dull', name: '切れ味が悪い', machines: cutters,
    parts: '指定の替刃。ソーチェンは機種に合う仕様のもの。目立て用の指定ヤスリ、耐切創手袋。',
    prevention: '刃を地面や石に触れさせず、使用後は樹液や木くずを除去します。',
    links: [['ハスクバーナ日本公式 YouTube・チェンの目立て', 'https://www.youtube.com/watch?v=JmTkm61fiQE'], ['STIHL チェンソーのお手入れ', stihlCare]]
  },
  {
    id: 'weak-air', name: '風量が弱い', machines: ['blower'],
    parts: '柔らかい布、必要なら機種指定のノズル。',
    prevention: '落葉や粉じんの多い作業のあとに吸入口を点検します。',
    links: [['マキタ MUB184Dの吸入口のお手入れ（37ページ）', makitaModel + '#page=37']]
  },
  {
    id: 'battery-dead', name: 'バッテリーを装着しても動かない', powers: ['battery'],
    parts: 'メーカー指定の適合電池・充電器。',
    prevention: '適合電池を使用し、保管・充電の温度条件を守ります。',
    links: [['マキタ MUB184Dのバッテリー取付図（16ページ）', makitaModel + '#page=16'], ['マキタ MUB184Dの保護表示（23ページ）', makitaModel + '#page=23']]
  },
  {
    id: 'no-charge', name: '充電できない', powers: ['battery'],
    parts: '指定充電器、指定バッテリー。',
    prevention: '水濡れ・衝撃・高温を避け、説明書に従って保管します。',
    links: [['マキタ MUB184Dの電池・充電に関する注意事項', makitaModel]]
  },
  {
    id: 'cord-dead', name: 'コードを接続しても動かない', powers: ['cord'],
    parts: '機種指定の条件に適合する延長コード。',
    prevention: '使用前にコードを点検し、刃や車両の通り道から離して配線します。',
    links: [['HiKOKI 取扱説明書検索', 'https://www.hikoki-powertools.jp/manual_view_domestic/']]
  },
  {
    id: 'electric-stop', name: '作業中に止まる・本体が熱い', powers: electric,
    parts: '柔らかい布またはブラシ。',
    prevention: '吸排気部を塞がず、機種が定める負荷・使用条件を守ります。',
    links: [['マキタ MUB184Dの取扱説明書', makitaModel]]
  },
  {
    id: 'safety', name: '停止スイッチ・安全装置が効かない', stop: true,
    parts: '機種指定の安全装置。選定と交換は修理窓口へ。',
    prevention: '使用前に取扱説明書の安全装置点検を行い、異常は整備記録に残します。',
    links: [['STIHL チェンソーのメンテナンス', stihlCare], ['丸山製作所 刈払機の取扱説明書', maruyamaManual]]
  },
  {
    id: 'blade-no-drive', name: 'エンジンは回るがトリマーの刃が動かない', machines: ['trimmer'], powers: ['engine'],
    parts: '機種指定の刃の清掃用品と手袋。替刃の適合は型番で確認します。',
    prevention: '枝径の上限を守り、作業の後は樹液や葉を落として説明書に従い刃を手入れします。',
    links: [['新ダイワ 取扱説明書検索', 'https://www.yamabiko-corp.co.jp/shindaiwa/support/manual/']]
  }
];

export const articles = [
  {slug:'blower/engine-stalls', machine:'blower', power:'engine', symptom:'stalls',
    title:'エンジンブロワーがすぐ止まるとき',note:'始動直後・送風開始時・暖まった後で止まるときの確認箇所を切り分けます。'},
  {slug:'chainsaw/starter-stuck', machine:'chainsaw', power:'engine', symptom:'starter-stuck',
    title:'チェーンソーのスターターが引けないとき',note:'ロープ出口・ケースの拡大図と、修理を依頼する目安。'},
  {slug:'brushcutter/stalls-on-throttle', machine:'brushcutter', power:'engine', symptom:'stalls-on-throttle', modelNames:['KC26RDVX1'],
    title:'草刈機がアクセルを握ると止まるとき',note:'草の巻き付き、丸山KC26RDVX1のエアクリーナーと燃料フィルターを図で点検します。'},
  {slug:'blower/makita/weak-air', machine:'blower', maker:'makita', power:'battery', symptom:'weak-air', modelNames:['MUB184D'],
    title:'マキタ MUB184Dの風量が弱いとき',note:'ブロワー底部の吸入口の位置と外側の汚れの取り方。'},
  {slug:'trimmer/hikoki/blade-stuck', machine:'trimmer', maker:'hikoki', power:'battery', symptom:'cutter-stuck', modelNames:['CH3656DA'],
    title:'HiKOKI CH3656DAの刃が動かないとき',note:'電池を外した後、刃列の枝や付着物を確認し、清掃・修理の判断をします。'},
  {slug:'mower/honda/blade-stuck', machine:'mower', maker:'honda', power:'battery', symptom:'cutter-stuck', modelNames:['HRG466XB'],
    title:'Honda HRG466XBの刈刃が動かないとき',note:'キーとバッテリーの取り外しから、刈刃の割れ・欠けの見分け方まで。'},
  {slug:'sprayer/honda/no-spray', machine:'sprayer', maker:'honda', power:'engine', symptom:'no-spray', modelNames:['WJR2525'],
    title:'Honda WJR2525で噴霧が弱い・出ないとき',note:'停止と残圧の処理後、タンクからホース・ノズルまで図で確認します。'},
  {slug:'battery-tools/no-charge', machine:'battery-tools', power:'battery', symptom:'no-charge',
    title:'バッテリー式造園機械が充電できないとき',note:'電池ケースと端子の外観、充電器の警告表示を確認します。'},

  {slug: 'chainsaw/engine-wont-start', machine: 'chainsaw', power: 'engine', symptom: 'no-start', modelNames:['GZ2700T','GZ2800T'],
    title: 'チェーンソーのエンジンがかからないとき',
    note: '燃料タンクとチェーンオイルのタンクを区別し、型番の説明書で使う燃料と冷間・暖機後それぞれの始動手順、チェーンブレーキの指定を確認します。始動に失敗した回数と、燃料を入れ替えた時期を販売店へ伝えると状況を説明しやすくなります。'},
  {slug: 'chainsaw/zenoah/poor-acceleration', machine: 'chainsaw', maker: 'zenoah', power: 'engine', symptom: 'poor-acceleration', modelNames:['GZ2700T','GZ2800T'],
    title: 'ゼノアのチェーンソーが吹け上がらないとき',
    note: 'GZ2700Tは公式機種ページで説明書と部品表を照合できます。燃料の種類を変えた直後に症状が出たか、無負荷でも回転が上がりにくいかを控え、フィルターは手元の機種の説明書に沿って点検してください。燃料系や回転数の調整は販売店に相談してください。'},
  {slug: 'chainsaw/husqvarna/no-chain-oil', machine: 'chainsaw', maker: 'husqvarna', symptom: 'no-oil',
    title: 'ハスクバーナのチェーンオイルが出ないとき',
    note: '公式ガイドバー解説では、バーの溝と給油孔が点検箇所です。清掃前に機種別説明書でガイドバーの着脱範囲を確認してください。清掃・補充後の潤滑の確認は、公式動画と機種の説明書が定める安全条件で行います。'},
  {slug: 'blower/makita/wont-start', machine: 'blower', maker: 'makita', power: 'battery', symptom: 'battery-dead', modelNames:['MUB184D'],
    title: 'マキタの充電式ブロワーが動かないとき',
    note: 'MUB184Dでは装着部の赤い表示が見えていると差し込み不足です。23ページで表示灯の意味を照合し、黄色が頻繁に点滅するときはマキタまたは販売店に点検を依頼してください。別機種は表示の意味や適合電池をその機種の説明書で確認します。'},
  {slug: 'brushcutter/engine-stalls', machine: 'brushcutter', power: 'engine', symptom: 'stalls', modelNames:['KC26RDVX1'],
    title: '草刈機のエンジンがすぐ止まるとき',
    note: '始動直後に止まるのか、草に刃を入れたときだけ止まるのかを記録します。作業中だけ止まるときは、遮断後に刈刃やヘッド周辺の草の巻き付きを目で確認してください。アイドリングで刈刃が動く場合は使用を中止します。'},
  {slug: 'trimmer/engine-blade-stuck', machine: 'trimmer', power: 'engine', symptom: 'blade-no-drive',
    title: 'エンジントリマーの刃が動かないとき',
    note: '枝を噛んだ直後の停止と、枝に当てる前から刃が動かない症状を区別して記録します。トリマーはエンジン音だけで刃が動く状態か判断できないため、停止・遮断したうえで刃の外観を確認してください。'}
];

export function applicableSymptoms(machine, maker, power) {
  const supported = machinePowers[machine] || Object.keys(powers);
  if (!Object.hasOwn(machines, machine) || (power && !supported.includes(power))) return [];
  return symptoms.filter(item => (!item.machines || item.machines.includes(machine)) &&
    (!item.powers || (power ? item.powers.includes(power) : item.powers.some(value => supported.includes(value))))).sort((first, second) => {
      const priority = item => Number(articles.some(article => article.symptom === item.id &&
        article.machine === machine && article.maker === maker && (!article.power || article.power === power)));
      return priority(second) - priority(first);
    });
}
