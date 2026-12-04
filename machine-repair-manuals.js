const zenoah = 'https://www.husqvarna.com/hbd/tdrdownload/v2/pub000093774/doc000238323/OM/TBMutX6GE_WbCEoMU0DhcbH4aco';
const maruyama = 'https://www.maruyama.co.jp/instruction/pdf/242533_01_KC26RDVX1.pdf';
const makita = 'https://www.makita.co.jp/product/files/881E19D6_DM566.pdf';
const hikoki = 'https://www.hikoki-powertools.jp/manual_view_domestic/pdf/C99724104_CH3656DA_312.pdf';
const honda = 'https://cf.hondappsv.com/files/OM/OM001614JPN/html/04-02.html';
const sprayer = 'https://cf.hondappsv.com/files/OM/OM001135THA/4MYH3M100_web.pdf';
const husqvarna = 'https://www.husqvarna.com/jp/learn-and-discover/how-to-maintain-a-chainsaw-guide-bar/';

const fuel = {
  title: '燃料口の表示と燃料の来歴を確認',
  pictures: [['fuel-caps', '燃料口とチェーンオイル口の表示の見分け方。位置とマークは機種により異なります。']],
  actions: [
    '冷えた機械を平らな場所に置き、火気のない屋外で作業します。キャップ周辺の木くずを拭き、銘板の型番から説明書を開きます。',
    '説明書の各部名称図で燃料口を特定します。残量と、使った燃料の種類・混合日を確認します。GZ2700T・GZ2800Tの説明書では、指定の2サイクルオイルとガソリンの混合比は50:1です。古さは色だけでは判断しにくいため、調製日が不明な燃料は混ぜ足さず、説明書に沿って交換・処分してください。',
    '給油後にキャップの締まりと漏れを確認します。漏れや強い燃料臭がある場合は始動しません。'
  ], reference: ['ゼノア 公式説明書「燃料」', zenoah + '#page=39']
};

const zenoahFilter = {
  title: 'GZ2700T・GZ2800Tのエアフィルターを清掃',
  pictures: [['zenoah-filter', 'シリンダーカバーを外す前と、外した後のフィルターの位置関係。固定部の位置は公式図で照合。'],
    ['filter-condition', '目が見える状態と、目詰まり・破れがある状態の比較。']],
  actions: [
    'エンジンを停止して冷やし、プラグキャップを外します。説明書の図で固定方法を確認し、シリンダーカバーとフィルターを順に外します。',
    'フィルターをブラシで掃うか、振って木くずを落とします。説明書が示すフィルターは洗剤と水で清掃できます。水分を残さず、目詰まりや破れ、縁の変形がないか確認します。',
    '損傷や密着不良があれば適合品に交換。フィルターホルダーに隙間なく座ることを見て、カバーを復元します。'
  ], reference: ['ゼノア「エアフィルターの清掃」', zenoah + '#page=50']
};

const zenoahPlug = {
  title: 'GZ2700T・GZ2800Tのプラグ先端を比較',
  pictures: [['plug-location', 'プラグキャップの下のプラグと、レンチを掛ける六角部の拡大模式図。'],
    ['plug-condition', '良好・汚れや濡れ・電極の摩耗の例。これだけで故障の原因は確定しません。']],
  actions: [
    '十分に冷え、燃料漏れがないことを確認。キャップを外し、プラグの周囲のゴミを除いてから、寸法の合うプラグレンチを六角部に掛けます。',
    '外したプラグの先端を図と見比べます。燃料で濡れた場合は始動時のかぶりも候補です。付着物の清掃や電極間隔の確認は説明書に従います。指定はNGK CMR6A、電極間隔0.75 mmです。',
    '絶縁体の割れや電極の摩耗があれば適合品へ。装着時は手でねじを掛け、斜めに入る感触があればやり直します。締め付けは機種とプラグの指定に従い、キャップとカバーを復元します。火花の露出試験は行わず、始動不良が続く場合は販売店へ。'
  ], reference: ['ゼノア「スパークプラグの点検」・主要諸元', zenoah + '#page=51'],
  extra: ['NGK プラグの外観写真と比較', 'https://www.ngk-sparkplugs.jp/ngk/sparkplugs/basic/qa/000015.html']
};

const zenoahFuelFilter = {
  title: '燃料タンク内の吸込フィルターを確認',
  pictures: [['tank-filter', 'タンク内で燃料ホースの先に付く吸込フィルターの模式図。']],
  actions: [
    '燃料が正しく、エアフィルターを点検しても始動後すぐ止まる場合は、吸込フィルターの詰まりも候補です。',
    'ゼノアのトラブルシューティングには詰まったフィルターの交換が記載されています。取り出し方、適合部品、ホースの扱いを手元の型番資料で確認できない場合は販売店に交換を依頼します。'
  ], reference: ['ゼノア「エンジンは始動するが停止する」', zenoah + '#page=57']
};

const maruyamaAir = {
  title: 'KC26RDVX1のクリーナーカバーとエレメントを確認',
  pictures: [['round-element', '閉じたクリーナーカバーのノッチと、開けた後のエレメント。外形を簡略化した図。'],
    ['filter-condition', '汚れや損傷の見分け方の概念図。丸山のエレメント形状とは異なります。']],
  actions: [
    'エンジン停止・冷却後、説明書のノッチの図を見てカバーを開け、エレメントを取り出します。ほこりで表面が覆われている、裂けている、形が崩れている場合を区別します。',
    'この型番の説明書では混合燃料での洗浄を指定しています。作業は火気のない換気の良い場所で説明書に従い、廃液を安全に扱える場合に限ります。損傷した部品や洗浄条件を確保できない場合は、適合部品を販売店へ相談します。',
    'エレメントを指定の状態に戻し、ノッチが完全に入るまでカバーを閉じます。エレメントを外したまま始動しません。'
  ], reference: ['丸山製作所「エアクリーナ」・「点火プラグ」', maruyama + '#page=28']
};

const maruyamaFuel = {
  title: 'KC26RDVX1の燃料フィルターに汚れがないか確認',
  pictures: [['tank-filter', '給油口から見た燃料フィルターとホースの位置関係。']],
  actions: [
    '燃料フィルターの作業はエンジンを停止して冷まし、火気がない換気の良い場所で行います。キャップとホルダ、フィルターの位置を説明書の図と照合します。',
    '説明書に沿ってフィルターを取り出し、ゴミの付着を見ます。汚れが強い場合は指定フィルターへ交換。ホースにひびや硬化がある、または燃料が漏れる場合は使用を中止し、修理に出します。',
    'フィルターがタンク内で自由に動くよう戻し、次にホルダを戻してキャップを締めます。漏れがなく、部品が元どおりであることを確認します。'
  ], reference: ['丸山製作所「燃料タンク・燃料フィルタ」', maruyama + '#page=29']
};

const coveredBlade = {title:'遮断後、刈刃とギヤケースの間を見る',
  pictures:[['brush-blade','草が巻き付きやすい刈刃のすぐ上。赤丸の付近を横から確認。']],
  actions:['刃が完全に止まり、点火プラグキャップの取り外しなど機種指定の誤始動防止を済ませてから外観を見ます。','石に当たった跡、曲がり、割れがあれば運転しません。張力のない草の除去は説明書が認める方法に従い、工具で刃をこじらないでください。'],
  reference:['丸山製作所 KC26RDVX1の点検・整備', maruyama + '#page=27']};

const starter = {title:'ロープが引けない・戻らないときの切り分け',
  pictures:[['starter','ロープの出口とハンドルの位置関係。指で戻したり、カバーを分解したりしない。']],
  actions:['エンジン停止・冷却後、露出しているロープに毛羽立ちや挟まりがないか、ケースが割れていないかを目視します。','引っ掛かり・戻らない・ケースの割れがあるときは作動させず修理に出します。リコイルばねには張力が残るため、外側の確認で止めます。'],
  reference:['ゼノア 公式説明書「スターターロープ」', zenoah + '#page=49']};

const battery = {title:'MUB184Dのバッテリー装着と警告表示を確認',
  pictures:[['makita-battery','装着部の赤い表示が見える状態と、奥まで差し込んで隠れた状態。']],
  actions:['スイッチを切り、適合品かバッテリー型番を確認します。割れ・膨らみ・異臭がある電池は装着も充電も行いません。','取り付け時にボタンの上側の赤い部分が見える場合は、いったん外し、説明書のレールに合わせて差し込みます。赤が隠れることを確認します。','黄色ランプが頻繁に点滅する場合は23ページの表示と照合し、販売店やマキタに点検を依頼します。'],
  reference:['マキタ MUB184D 電池取付図', makita + '#page=16'], extra:['マキタ MUB184D 保護表示',makita+'#page=23']};

const blower = {title:'MUB184Dの底面の吸入口を確認',
  pictures:[['blower-intake','充電式ブロワの本体底面。赤丸の格子が吸入口です。']],
  actions:['スイッチを切り、バッテリーを外します。本体底部の格子を見て、外からくっついている落葉や粉じんを除きます。','手が届く外面は乾いた布か、薄めた中性洗剤を付けた布で拭きます。吸入口に工具を入れず、水洗いは避けます。','ノズルを取付図どおりに装着し、風量を確認。擦れる音や風量低下が続く場合はファン周りの点検を依頼します。'],
  reference:['マキタ MUB184D 吸入口とお手入れ', makita+'#page=37']};

const description = {
  zero:'0円（手持ちの用品で外観点検する場合）。交換部品代・販売店工賃は型番と状態を伝えて見積もり。',
  bench:'清掃は手持ちの用品を使えば追加部品代0円。適合部品・診断料・工賃は購入店へ事前に確認。',
  shop:'修理費は販売店見積もり。診断料、部品代、工賃を確認。'
};

export const manuals = {
  'blower/engine-stalls': {
    model:'エンジンブロワーの一般点検。参照例はゼノア EBZ7500', level:'初級',minutes:'約5〜10分（冷却を除く）',
    causes:'燃料不足や指定外の燃料、冷間・暖機後の操作の違い、吸気の詰まり。',
    tools:'外観用の布、機種指定の保護具。',parts:'機種に合うエアフィルターは公式部品表で照合。',cost:description.zero,
    steps:[{title:'止まるタイミングと燃料・吸気を照合',
      pictures:[['filter-condition','吸気フィルターの汚れと破れの概念図。開け方と実際の位置は型番ごとの公式図で照合。']],
      actions:['始動直後に止まる場合は、停止・冷却後に燃料量とチョークの位置を確認。背負い式は安全に下ろし、説明書の暖機手順と照合します。','風量を上げたときに止まる場合は、吸入口の外側を確認します。エアフィルターを点検できる機種は、機種の説明書でカバーの位置・固定方法・清掃方法を確認します。','暖まると止まる場合や燃料臭がある場合は、繰り返し始動をせず販売店へ。'],
      reference:['ゼノア EBZ7500 公式説明書・部品表','https://www.zenoah.com/jp/document-search/blowers/ebz7500/']}],
    verify:'指定部品を元に戻し、安全条件と漏れの有無を確認して説明書に沿って始動。',
    next:'無負荷でも止まる場合は、燃料を用意した日と停止までの時間を販売店へ伝えます。'
  },
  'chainsaw/engine-wont-start': {
    model:'ゼノア GZ2700T・GZ2800T', level:'中級', minutes:'約20〜40分（冷却・乾燥を除く）',
    causes:'燃料の取り違え・劣化、吸気の詰まり、プラグの汚損、燃料供給不良。',
    tools:'柔らかいブラシ、適合プラグレンチ、隙間ゲージ、保護手袋。',
    parts:'適合エアフィルター、NGK CMR6A、燃料系は部品表で照合。', cost:description.bench,
    steps:[fuel,zenoahFilter,zenoahPlug,zenoahFuelFilter],
    verify:'カバーとキャップの固定、燃料漏れの有無を確認してから、給油場所を離れ、説明書の安全な始動手順を実施します。刃がアイドリングで回る場合は直ちに停止します。',
    next:'清掃・適合部品への交換後も始動しない場合、燃料供給や点火系を販売店に点検してもらいます。'
  },
  'chainsaw/zenoah/poor-acceleration': {
    model:'ゼノア GZ2700T・GZ2800T', level:'初級〜中級', minutes:'約15〜25分（冷却・乾燥を除く）',
    causes:'エアフィルターの目詰まり、指定外の燃料、燃料供給不良。',
    tools:'柔らかいブラシ、保護手袋。', parts:'適合するエアフィルター、必要時のみ。',cost:description.bench,
    steps:[zenoahFilter,fuel,zenoahFuelFilter],
    verify:'カバーとキャップの固定と漏れがないことを確認し、説明書に沿って始動します。',
    next:'無負荷でも回転が上がりにくい場合は再試行せず、燃料系やキャブレターの点検を依頼します。'
  },
  'chainsaw/husqvarna/no-chain-oil': {
    model:'ハスクバーナ。バー着脱は手元の型番の説明書を優先', level:'中級', minutes:'約10〜25分（冷却を除く）',
    causes:'油量不足、バーの給油孔や溝の詰まり、給油系の故障。',
    tools:'保護手袋、型番指定のガイドバー工具・清掃具。',parts:'指定チェーンオイル。バーの損傷時は適合バー。',cost:description.bench,
    steps:[{title:'給油孔とレール溝の詰まりを点検', pictures:[['bar-oil','バー根元の給油孔と、チェーンが走るレール溝の位置関係。']],
      actions:['切断を中止し、動力を遮断。タンクの油量とオイルの規格を確認します。',
        '手元の説明書で利用者によるバー着脱が認められている場合に限り、指定工具で取り外します。公式図で給油孔を確かめ、バー溝と給油孔に詰まった木くずを指定の清掃具で除きます。',
        'バーとチェーンは説明書どおりに復元し、張りを確認。青黒い変色や溝の変形が見えた場合は使用を中止します。'],reference:['ハスクバーナ公式 バー溝・給油孔の図と動画',husqvarna]}],
    verify:'指定手順で潤滑が確認できてから切断を再開してください。',
    next:'油が送られない状態が続く場合はオイルポンプ・油路の点検を依頼します。'
  },
  'chainsaw/starter-stuck': {
    model:'エンジンチェーンソー共通の外観確認',level:'初級（外観のみ）',minutes:'約3〜5分（冷却を除く）',
    causes:'ロープの摩耗、リコイル機構やエンジン側の異常。',tools:'外観点検のみ。',parts:'機種に適合するスターター部品は修理店で特定。',cost:description.shop,
    steps:[starter],verify:'異常があるまま再始動しません。',next:'ばねや内部機構には触れず、ロープが戻らないか、まったく引けないかを販売店へ伝えます。'
  },
  'brushcutter/engine-stalls': {
    model:'丸山製作所 KC26RDVX1。草の巻き付きは一般点検',level:'初級〜中級',minutes:'約15〜30分（冷却・乾燥を除く）',
    causes:'刈刃周辺の草の巻き付き、吸気詰まり、燃料供給不良。',
    tools:'保護手袋、説明書に指定の清掃用品。',parts:'適合エレメントまたは燃料フィルター。',cost:description.bench,
    steps:[coveredBlade,maruyamaAir,maruyamaFuel],
    verify:'各部を元に戻し、燃料漏れがないことと、説明書どおり始動してアイドリング時に刈刃が止まることを確認。',
    next:'暖機後に繰り返し止まる場合は、発生時間と作業負荷を伝えて点検を依頼します。'
  },
  'brushcutter/stalls-on-throttle': {
    model:'丸山製作所 KC26RDVX1。草の巻き付きは一般点検',level:'初級〜中級',minutes:'約15〜30分（冷却・乾燥を除く）',
    causes:'刈刃への巻き付き、エレメントの汚れ、燃料フィルターの詰まり。',tools:'保護手袋、機種指定の清掃用品。',parts:'適合エレメント、燃料フィルター。',cost:description.bench,
    steps:[coveredBlade,maruyamaAir,maruyamaFuel],
    verify:'復元後に漏れがないことを確認。アイドリングで刈刃が回るなら直ちに停止します。',
    next:'草に触れていない状態でもアクセルを握ると止まる場合は、燃料系・吸気系の点検を依頼します。'
  },
  'blower/makita/wont-start': {
    model:'マキタ MUB184D',level:'初級',minutes:'約3〜5分（冷却・充電を除く）',causes:'装着不足、残量不足、保護機能の作動。',tools:'目視。',parts:'必要時のみ適合する純正電池。',cost:description.zero,
    steps:[battery],verify:'説明書どおりに電池を装着し、警告表示が出ないことを確認します。',next:'適合する充電済み電池でも動かない場合は本体・充電器・電池の型番と警告表示を伝えて修理に出します。'
  },
  'blower/makita/weak-air': {
    model:'マキタ MUB184D',level:'初級',minutes:'約5〜10分',causes:'底部の吸入口に粉じんや落葉、ノズル取付不良。',tools:'柔らかい布。',parts:'損傷時のみ適合ノズル。',cost:description.zero,
    steps:[blower],verify:'本体とノズルの復元後、安全な場所で風量を確認します。',next:'内部異音、外側の清掃後も風量が弱い場合は分解せず修理窓口へ。'
  },
  'trimmer/engine-blade-stuck': {
    model:'エンジン式トリマー共通の外観確認',level:'初級（外観のみ）',minutes:'約5分（冷却を除く）',causes:'枝の噛み込み、刃の変形、駆動部の異常。',tools:'厚手の保護手袋。',parts:'刃や駆動部品の適合は修理店で確認。',cost:description.shop,
    steps:[{title:'刃列と噛み込んだ枝を横から確認',pictures:[['trimmer-teeth','刃の間に枝が挟まった場合の位置関係。']],
      actions:['遮断後に赤丸付近を横から見て、噛み込んだ枝、曲がった刃、金属の擦れ跡を区別します。','張力のある枝は引き抜かず作業を中止。取扱説明書で許されている作業のみ行い、刃の変形や駆動部の異音は販売店へ。'],
      reference:['新ダイワ エンジン機の取扱説明書検索','https://www.yamabiko-corp.co.jp/shindaiwa/support/manual/']}],
    verify:'枝を除去できた場合も、刃列の変形と固定部を点検してから説明書に沿って再始動します。',next:'噛み込みがないのにエンジン回転に刃が追従しない場合はクラッチやギヤの点検へ。'
  },
  'trimmer/hikoki/blade-stuck': {
    model:'HiKOKI CH3656DA',level:'初級（外部清掃）',minutes:'約5〜10分',causes:'噛み込み、樹液やさびの付着、駆動部の異常。',tools:'厚手の保護手袋、説明書指定のブラシ。',parts:'刃の交換は購入店に依頼。',cost:description.zero,
    steps:[{title:'電池を外して刃列の付着物を見る',pictures:[['trimmer-teeth','長いブレードの刃列に枝が入った例。']],
      actions:['スイッチを切り、蓄電池を抜いて刃が止まっていることを確認。枝を外した反動で刃が動くことがあるため、張力のある枝は無理に外しません。','樹液やさびで刃が固着した場合は、説明書の故障診断に従いワイヤブラシなどで付着物を取り除きます。刃の変形・割れは交換を依頼します。'],
      reference:['HiKOKI CH3656DA 取扱説明書',hikoki]}],
    verify:'異物が残っていないことと刃の損傷がないことを確かめてから、説明書の試運転方法を使います。',next:'同じ症状が出る場合は購入店へ。'
  },
  'mower/honda/blade-stuck': {
    model:'Honda HRG466XB',level:'初級（外観のみ）',minutes:'約5〜10分',causes:'刃の欠損・変形、堆積物、駆動部の異常。',tools:'厚手の手袋。',parts:'刈刃の研磨や交換は販売店・サービス指定店へ。',cost:description.shop,
    steps:[{title:'本体下の刈刃を確認',pictures:[['mower-blade','刃先と立ち上がり部を比較。赤丸は割れの例。']],
      actions:['モーターを停止し、電源スイッチキーとバッテリーを取り外し、厚手の手袋を着用します。HRG466XBでは説明書の手順に従って本体を右側に倒します。','割れ・欠損・曲がり・摩耗を見ます。刃先が丸く摩耗している場合は研磨を、異常な変形や割れがある場合は交換を販売店へ依頼します。'],
      reference:['Honda HRG466XB 刈刃の公式点検図',honda]}],
    verify:'損傷があるときは再開しません。点検後は本体を定位置に戻してから、説明書の作動確認を行います。',next:'刃に異常が見つからず動かない場合は電池残量・キー・警告を確認し、販売店へ。'
  },
  'sprayer/honda/no-spray': {
    model:'Honda WJR2525。ノズルの形状は装着品で確認',level:'初級（外観のみ）',minutes:'約5〜10分（圧抜き・洗浄を除く）',causes:'ホース折れ、ノズルの詰まり、液量不足、ポンプ側の異常。',tools:'使用薬剤と説明書が指定する保護具。',parts:'適合ノズルやホースは仕様表で確認。',cost:description.zero,
    steps:[{title:'タンクからノズルまでを順に目視',pictures:[['spray-line','タンク、ポンプ、ホース、ノズルの順。赤丸は折れや詰まりを疑う箇所。']],
      actions:['運転を止め、メーカー指定の手順で残圧を抜いてから点検します。使用薬剤のラベルに従い、保護具を着用します。残圧がある状態で継手を緩めないでください。','タンク残量、ホースの折れや亀裂、ノズル出口の外観を順に確認します。ノズル形状と着脱手順は装着品の説明書と照合します。ノズルを口で吹いたり、針で穴を広げたりしないでください。'],
      reference:['Honda WJR2525 ノズル構成・組立図（英語）',sprayer+'#page=18']}],
    verify:'復元後、機種の説明書が認める方法で清水を使用し、漏れと噴霧の状態を確認します。',next:'漏れや圧力不足が続く場合はポンプや調圧部を分解せず販売店へ。'
  },
  'battery-tools/no-charge': {
    model:'対応充電器の表示を型番別に参照',level:'初級（外観のみ）',minutes:'約5分（温度待機・充電を除く）',causes:'温度待機、電池や充電器の組み合わせ違い、損傷。',tools:'目視。',parts:'メーカー指定の適合電池・充電器。',cost:description.zero,
    steps:[{title:'充電ランプと電池の外観を確認',pictures:[['battery-charger','電池の装着部と充電器の表示灯。ランプの色は機種ごとに確認。']],
      actions:['充電器の型番と電池の型番が適合するか確認します。ケースに割れ・膨らみ・異臭があれば充電を中止します。','ランプの色と点滅周期を控え、充電器の説明書と照合。温度待機表示なら指定温度に戻るのを待ちます。故障表示が続くときは再試行せず販売店へ。'],
      reference:['マキタ 適合電池・充電器の製品情報','https://www.makita.co.jp/product/']}],
    verify:'正常な充電表示が出るか、説明書どおりに確認します。',next:'異常表示が続く場合は電池と充電器の両方を購入店へ相談します。'
  }
};

export const inspectionPictures = {
  'no-start':'fuel-caps', stalls:'fuel-caps', 'stalls-on-throttle':'filter-condition',
  'poor-acceleration':'filter-condition', 'rough-idle':'plug-condition', 'fuel-leak':'tank-filter',
  vibration:'brush-blade', 'no-oil':'bar-oil', 'cutter-stuck':'trimmer-teeth', dull:'trimmer-teeth',
  'weak-air':'blower-intake', 'battery-dead':'makita-battery', 'no-charge':'battery-charger',
  'cord-dead':'stop-switch', 'electric-stop':'battery-charger', safety:'stop-switch',
  'blade-no-drive':'trimmer-teeth', 'starter-stuck':'starter', 'no-spray':'spray-line'
};
