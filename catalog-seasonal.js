export const seasonalCare = new Map([
  ['キンモクセイ', {
    pruning: '大きさを抑えたい木は年1回を目安に、花が終わった後か、春の寒さが緩んでから整えます。夏に花芽をつくるため、夏から開花前は全体の刈り込みを控えます。',
    growing: '日当たりと風通しを確保します。地植えで根づいた株は、夏に長く雨が降らず土が乾いたときに水を補います。地植えの寒肥は2〜3月が目安です。',
    price: ['四季咲き品種のポット苗の掲載例は税込1,599円。品種・サイズ・送料・在庫は販売ページで確認してください。','https://www.hanahiroba.com/c/gr2821/0000003454/0000003466/0000004524/niwaki_mokusei_shiki_kinmokusei'],
    months: [[2,3,'feed','寒肥'],[3,4,'prune','春の整枝'],[7,9,'avoid','花芽を守る'],[7,8,'water','土の乾きを確認'],[10,11,'prune','開花後に整枝']],
    sources: [['KINCHO園芸の栽培資料','https://www.kincho-engei.co.jp/cultivation/detail/5233/'],
      ['新津フラワーランドの管理資料','https://nf-land.com/care/402/']]
  }],
  ['アジサイ', {
    pruning: '毎年の手入れでは、花がらを取る場合は花後に1回が目安です。翌年の花を残したい場合は、秋から冬に枝を深く切り戻す作業を控えます。',
    growing: '保水性と水はけがある土に植え、強い西日を避けます。土の表面が乾き始めたら水を与えます。芽が動き始める3月下旬が地植えの施肥の一例です。',
    months: [[3,3,'feed','芽出しの施肥'],[6,9,'water','土の乾きに注意'],[7,7,'prune','花後に花がら整理'],[10,12,'avoid','深い切り戻しを控える'],[1,2,'avoid','深い切り戻しを控える']],
    sources: [['KINCHO園芸の栽培資料','https://www.kincho-engei.co.jp/cultivation/detail/5038/'],
      ['英国王立園芸協会の剪定資料','https://www.rhs.org.uk/plants/hydrangea/pruning-guide']]
  }],
  ['クロマツ', {
    pruning: '仕立てた庭木は年2回が目安です。5月ごろに伸びる新芽を見てみどり摘みを行い、11〜1月に混み合った枝や古葉を整理します。緑の葉が付いていない古枝までの強い切り戻しは控えます。',
    months: [[5,5,'prune','みどり摘み'],[11,12,'prune','枝・古葉の整理'],[1,1,'prune','枝・古葉の整理']],
    sources: [['小平市のみどりの相談資料','https://www.city.kodaira.lg.jp/kurashi/files/38415/038415/att_0000002.pdf#page=7']]
  }]
,
  ['ハナミズキ', {
    pruning: '樹形が自然に整う木です。年に一度、落葉後に枝の重なりを見て、必要な枝だけを整理します。春の花を残したい枝は、冬でも枝先の花芽を確認してから切ります。',
    growing: '日当たりのよい場所と水はけのよい土を選びます。夏に乾燥が続くときは水切れに注意します。施肥は2月が一例です。',
    price: ['白花の根巻き大苗の掲載例は税込6,470円。閲覧時は完売表示でした。送料・入荷状況は販売ページで確認してください。','https://www.hanahiroba.com/c/gr2821/0000003428/0000004764/0000004777/niwaki_hanamizuki_kuraudonain'],
    months: [[12,12,'prune','落葉後の軽い整枝'],[1,2,'prune','落葉後の軽い整枝'],[2,2,'feed','冬の施肥'],[7,8,'water','乾燥を確認']],
    sources: [['三島市の管理資料','https://www.city.mishima.shizuoka.jp/page/21486.html'],['KINCHO園芸の栽培資料','https://www.kincho-engei.co.jp/cultivation/detail/5103/']]
  }],
  ['オリーブ', {
    pruning: '形を整える剪定は年1回が目安です。東京の栽培例では根が休眠する2月ごろに枝を透かします。収穫したい場合は、翌年に花がつく新しい枝を生育中に一律に切りそろえないようにします。',
    growing: '日当たりを確保し、過湿と極端な乾燥の両方を避けます。肥料は生育期に株の状態を見て与えます。',
    health: '葉や枝の表面が黒く汚れたようになる場合は、アブラムシやカイガラムシの排せつ物に菌が繁殖するすす病が候補です。葉裏や枝の付け根も観察し、原因の虫が見つかったら種類を確かめてから防除方法を選びます。',
    months: [[2,2,'prune','休眠中に枝を透かす'],[7,11,'watch','果実や枝葉の異変を確認']],
    sources: [['中野区の栽培資料','https://www.city.tokyo-nakano.lg.jp/kurashi/kankyo/ondankataisaku/hanatomidori2024akizigyouhoukoku.files/ori-bu.pdf#page=1']]
  }],
  ['サザンカ', {
    pruning: '生け垣の刈り込みは春の芽出し前に年1回を目安に検討します。9〜10月に伸び過ぎた枝を整える場合は、つぼみのない枝を選び、開花前に生け垣全体を深く刈り込むのは控えます。',
    growing: '適度に湿り気があり、水がたまらない土を選びます。2月に緩効性肥料を施す管理例があります。',
    health: '葉がまとまって食べられ、葉裏に幼虫が並ぶ場合はチャドクガが疑われます。幼虫や落ちた葉に触れず、剪定を中断し、造園業者に対応を相談してください。',
    months: [[2,2,'feed','冬の施肥'],[3,3,'prune','芽出し前の刈り込み'],[9,10,'avoid','つぼみのある枝は残す']],
    sources: [['三島市の生け垣管理資料','https://www.city.mishima.shizuoka.jp/page/1806.html'],['KINCHO園芸のチャドクガ資料','https://www.kincho-engei.co.jp/resolution/detail/5359/']]
  }],
  ['サルスベリ', {
    pruning: '樹形を整える場合は年1回、落葉後から芽吹き前が目安です。花は春以降に伸びる枝の先につきます。その年の花を楽しむなら、新梢が伸びた後の全体の切り戻しは控えます。',
    growing: '日当たりと水はけのよい場所を選びます。寒肥は1〜2月、鉢植えの植え替えは3〜4月が目安です。',
    months: [[12,12,'prune','落葉後の整枝'],[1,3,'prune','芽吹く前の整枝'],[1,2,'feed','寒肥'],[3,4,'plant','鉢の植え替え']],
    sources: [['城陽市の栽培資料','https://www.city.joyo.kyoto.jp/cmsfiles/contents/0000007/7728/22_0715.pdf#page=6']]
  }],
  ['ヤマボウシ', {
    pruning: '枝の混み具合を落葉後に年1回見直し、必要な枝を整理します。自然な枝ぶりを楽しむ木なので、同じ高さにそろえる切り方や、花芽がついた枝先の一律の切り戻しは控えます。',
    growing: '冬の休眠期が植え付けの目安です。施肥は1〜2月を目安に、生育状態に応じて判断します。',
    months: [[11,12,'prune','落葉後の軽い整枝'],[1,2,'prune','落葉後の軽い整枝'],[1,2,'feed','冬の施肥'],[12,12,'plant','休眠期の植え付け'],[1,3,'plant','休眠期の植え付け']],
    sources: [['Botanicaの栽培資料','https://botanica-media.jp/libraries/plants/posts/30'],['日本緑化センターの剪定資料','https://www.jpgreen.or.jp/kyoukyu_jyouhou/gijyutsu/sentei/index.html']]
  }],
  ['ライラック', {
    pruning: '樹形が整う株は、必要な年に花後の1回を目安に混み合った古枝を抜きます。翌春の開花を優先する場合は、前年に伸びた枝を花前にまとめて切り戻すのを控えます。',
    growing: '地植えで根づいたあとは、夏に土がひどく乾く場合に水を補います。施肥の一例は2〜3月の寒肥と、6月ごろの花後の施肥です。',
    months: [[2,3,'feed','寒肥'],[5,6,'prune','花後に古枝を整理'],[6,6,'feed','花後の施肥'],[7,8,'water','水切れを確認']],
    sources: [['KINCHO園芸の栽培資料','https://www.kincho-engei.co.jp/cultivation/detail/5327/'],['仙台市公園緑地協会の花木資料','https://sendai-green-association.jp/consul/data/niwaki/']]
  }],
  ['フジ', {
    pruning: '仕立てたフジは夏と落葉中の冬の年2回が目安です。夏は伸びた脇づるを短くし、冬は同じ脇枝をさらに整えます。骨格の枝や、花芽が見えている枝を開花前に一律に切らないようにします。',
    months: [[1,2,'prune','落葉中に脇枝を調整'],[7,8,'prune','花後に伸びた脇づるを整理']],
    sources: [['英国王立園芸協会の剪定資料','https://www.rhs.org.uk/plants/wisteria/pruning-guide'],['仙台市公園緑地協会の花木資料','https://sendai-green-association.jp/consul/data/niwaki/']]
  }]
]);
