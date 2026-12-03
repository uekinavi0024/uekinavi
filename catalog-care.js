(() => {
  const sources = {
    light: 'https://www.rhs.org.uk/plants/types/trees/trees-shrubs-light-pruning',
    groups: 'https://www.rhs.org.uk/pruning/rhs-pruning-groups',
    evergreen: 'https://www.rhs.org.uk/plants/types/shrubs/evergreen-pruning-guide',
    after: 'https://www.rhs.org.uk/plants/types/shrubs/pruning-early-flowering',
    late: 'https://www.rhs.org.uk/plants/types/shrubs/summer-autumn-pruning-guide',
    fruit: 'https://www.ja-atsugi.or.jp/resources/images/about/jyouhousi/greenartatsugi/2024/greenartatsugi_202401.pdf#page=8',
    stone: 'https://www.rhs.org.uk/fruit/plums/pruning',
    cherry: 'https://www.rhs.org.uk/fruit/cherries/grow-your-own',
    hydrangea: 'https://www.rhs.org.uk/plants/hydrangea/pruning-guide',
    wisteria: 'https://www.rhs.org.uk/plants/wisteria/pruning-guide',
    rose: 'https://www.rhs.org.uk/plants/roses/shrub/pruning-guide',
    bramble: 'https://www.rhs.org.uk/fruit/raspberries/grow-your-own',
    pine: 'https://center.hyogohanamachi.jp/tayori_pdf/center_tayori_12.pdf#page=10',
  };
  // Timing for light maintenance on established plants, unless specified.
  const schedules = {
    light: ['晩冬〜芽吹き前', '枯れ枝や交差枝を必要な分だけ整理します。自然樹形を保ちたい場合は枝先を一律に切り詰めないようにします。'],
    evergreen: ['春、強い冷え込みが収まってから', '混み合う枝を少し透かします。花や実を観賞する場合は、時期をずらして花芽や実の付く枝を残します。'],
    after: ['花が終わった直後', '花の付いた枝を軽く整えます。翌年の花芽を残すため、花後に伸びた枝を後からまとめて切り詰めるのは控えます。'],
    late: ['晩冬〜早春の芽吹き前', '古い枝や弱い枝を間引きます。その年に伸びる枝に花が付くタイプでは、新しく伸びる枝を残せるように整えます。'],
    sap: ['夏の終わり〜初秋、葉があるうち', '樹液が流れやすい時期の太枝切りを避け、必要な枝だけを軽く整理します。'],
    conifer: ['春〜初夏、新芽が伸びる時期', '樹形を乱す枝を葉の付いた範囲で軽く整えます。芯や、葉のない古枝まで切り戻す強剪定は控えます。'],
    fruit: ['落葉後〜芽吹き前の休眠期', '採光を確保するため混み合う枝を間引きます。果実を付ける短枝や結果母枝の付き方は樹種と仕立て方に合わせます。'],
    citrus: ['強い寒さが和らいだ早春', '採光を妨げる枝や立ち枝を間引き、結果母枝を残します。花や実の量を優先する年は軽めに整えます。'],
    cover: ['春の新芽が動く前。はみ出した茎は生育期に随時', '傷んだ葉や枯れた茎を取り除きます。株全体の刈り込みは、低く刈っても再生する品種か確認して行います。'],
    vine: ['生育中の軽い誘引・整理。まとまった剪定は花・実の時期を確認してから', '支柱などからはみ出すつるを整えます。翌年の花や実を付ける枝が判別できるまでは強く切り戻さないようにします。'],
    mixed: ['花や実が不要な枝の軽い整理は花後が目安', '同じ属でも落葉・常緑や開花する枝が異なります。枯れ枝などの整理を基本に、切り戻しの時期は種や品種が分かってから決めます。'],
  };
  const aliases = Object.fromEntries(
    `フェイジョア Acca
レッドロビン Photinia
トウネズミモチ Ligustrum
ギンバイカ Myrtus
カラタネオガタマ Magnolia
ツバキ Camellia
ブラシノキ Melaleuca
メラレウカ Melaleuca
ジューンベリー Amelanchier
ノムラモミジ Acer
シラカバ Betula
ニセアカシア Robinia
ゴールドクレスト Cupressus
ブルーアイス Cupressus
エメラルド Thuja
スカイロケット Juniperus
ブルーカーペット Juniperus
ニオイヒバ Thuja
チャボヒバ Chamaecyparis
ドイツトウヒ Picea
プンゲンストウヒ Picea
カイヅカイブキ Juniperus
オオムラサキツツジ Rhododendron
シャクナゲ Rhododendron
ライラック Syringa
アナベル Hydrangea
カシワバアジサイ Hydrangea
ビバーナム Viburnum
アベリア Linnaea
ローズマリー Salvia
ラベンダー Lavandula
バラ Rosa
ミカン Citrus
スダチ Citrus
カボス Citrus
ハッサク Citrus
カキ Diospyros
ブルーベリー Vaccinium
ラズベリー Rubus
ブラックベリー Rubus
リンゴ Malus
サクランボ Prunus
ブドウ Vitis
タマリュウ Ophiopogon
ギボウシ Hosta
ヒューケラ Heuchera
アジュガ Ajuga
セダム Sedum
クラピア Phyla
ヒメイワダレソウ Phyla
シバザクラ Phlox
アイビー Hedera
ハツユキカズラ Trachelospermum
ワイヤープランツ Muehlenbeckia
ディコンドラ Dichondra
ノシバ Zoysia
リシマキア Lysimachia`.split('\n').map(row => row.split(' '))
  );
  // Descriptions at genus level avoid assigning a shared trait to every variety.
  const genera = Object.fromEntries(`Rhododendron|after|ツツジやシャクナゲの仲間。花の色や形、葉が冬も残るかは種類で異なります。
Rubus|mixed|キイチゴの仲間。小さな粒が集まった実が特徴で、つる状に伸びるものや直立するものがあります。
Acer|sap|カエデの仲間。葉の切れ込みや秋の葉色に変化があり、翼の付いた実を付けます。
Ilex|mixed|モチノキの仲間。常緑種と落葉種があり、雌株の赤い実を観賞する種類があります。
Salix|light|ヤナギの仲間。細い葉や春の花穂が見られ、水辺に生える種類も多くあります。
Euonymus|mixed|ニシキギの仲間。紅葉や、熟すと割れて中の種子が見える実を楽しめる種類があります。
Symplocos|evergreen|ハイノキの仲間。葉の縁や花の付き方が見分けの手がかりになります。
Ficus|mixed|イチジクの仲間。花はイチジク状の花のうの内側に付き、直立する木やつる性の種類があります。
Elaeagnus|mixed|グミの仲間。葉に細かな鱗片があり、銀色を帯びる種類や赤い実を付ける種類があります。
Quercus|light|コナラやカシの仲間。どんぐりを付け、落葉する種類と葉が冬まで残る種類があります。
Lonicera|after|スイカズラの仲間。つる性と低木があり、筒状の花や実が見分けの手がかりになります。
Vaccinium|mixed|スノキやブルーベリーの仲間。つぼ形の花を付ける種類が多く、果実の色は種によって異なります。
Clematis|vine|クレマチスの仲間。開花する枝が品種によって違うため、花後に軽く整え、強剪定前に剪定タイプを確認します。
Rosa|mixed|バラの仲間。花や実を楽しめる種類があり、一季咲きと繰り返し咲く種類で枝の扱いが違います。
Viburnum|after|ガマズミやオオデマリの仲間。小花をまとまって付ける種類が多く、実も観賞対象になります。
Spiraea|mixed|シモツケの仲間。小さい花がまとまって咲き、春咲きと夏咲きがあります。
Hydrangea|mixed|アジサイの仲間。球状や円すい状など花房に違いがあり、花を付ける枝も種類によって異なります。
Magnolia|mixed|モクレンの仲間。大きめの花が見どころで、葉が出る前に咲く落葉種や常緑種があります。
Hibiscus|mixed|ムクゲやフヨウの仲間。大きな花が特徴で、低木から宿根草や一年草まで含まれます。
Deutzia|after|ウツギの仲間。春から初夏に白や淡い桃色の花を付ける種類があります。
Citrus|citrus|ミカンの仲間。香りのある葉や花を付け、果実の味や使い方は品種によって異なります。
Betula|sap|カバノキの仲間。明るい色や薄くはがれる樹皮、垂れる花穂が見分けの手がかりになります。
Callicarpa|late|ムラサキシキブの仲間。秋に紫色の実を付ける種類が多く、白い実のものもあります。
Ligustrum|mixed|イボタノキやネズミモチの仲間。小花が集まって咲き、生垣に使われる種類もあります。
Lindera|mixed|クロモジの仲間。枝や葉に香りがある種類があり、葉の形や実も見分けの手がかりです。
Zanthoxylum|light|サンショウの仲間。葉や果皮に香りがある種類が多く、枝にとげを持つものがあります。
Lespedeza|late|ハギの仲間。マメ科らしい蝶形の花を付け、枝が弓なりに伸びる種類があります。
Weigela|after|タニウツギの仲間。枝に筒形の花が付き、花色は種類で異なります。
Malus|fruit|リンゴやカイドウの仲間。春の花を観賞する種類と収穫を目的に育てる品種があります。
Fraxinus|light|トネリコの仲間。複数の小葉からなる葉が多く、翼の付いた実が特徴です。
Alnus|light|ハンノキの仲間。細長い花穂と、熟すと松かさに似た形になる果穂が見られます。
Diospyros|mixed|カキノキの仲間。食用のカキのほか、実や樹形を観賞する種類があり、常緑種も含まれます。
Cornus|light|ミズキの仲間。花の周りの苞が目立つ種類や、葉や枝の色が見どころの種類があります。
Pinus|conifer|マツの仲間。針のような葉が束になり、松かさを付けます。
Pittosporum|evergreen|トベラの仲間。厚みのある葉や、熟して開いた実の内側に見える種子が観察できます。
Abies|conifer|モミの仲間。平たい針葉を持つものが多く、球果が枝の上に立つのが見分けの手がかりです。
Eurya|evergreen|ヒサカキの仲間。小ぶりの葉が多く、葉の付け根に小さな花を付けます。
Vitis|fruit|ブドウの仲間。巻きひげでつかまり、房状に果実を付ける木本性のつる植物です。
Camellia|after|ツバキやサザンカの仲間。つやのある葉と花が見どころで、開花期は種や品種によります。
Daphne|after|ジンチョウゲの仲間。花に芳香を持つ種類があり、植え付け後は自然な樹形で育てやすい低木です。
Ardisia|evergreen|ヤブコウジやマンリョウの仲間。低い位置や葉の下に実を付ける種類があります。
Carpinus|light|シデの仲間。葉の細かなぎざぎざや、苞が連なった果穂が見分けの手がかりです。
Berberis|mixed|メギの仲間。とげを持つ種類があり、花に加え赤い実を楽しめるものもあります。
Rhamnus|mixed|クロウメモドキの仲間。小さな花と丸い実が付き、落葉・常緑は種類によります。
Osmanthus|evergreen|モクセイの仲間。葉は向かい合って付き、芳香のある花を付ける種類があります。
Cinnamomum|evergreen|クスノキやニッケイの仲間。葉に複数の太い脈が見える種類があり、葉や樹皮に香りを持つものがあります。
Juniperus|conifer|ビャクシンの仲間。直立するものと地面をはうものがあり、うろこ状や針状の葉を付けます。
Picea|conifer|トウヒの仲間。枝に針葉が付き、熟す球果は枝から垂れるのが特徴です。
Toxicodendron|light|ウルシの仲間。葉や樹液に触れるとかぶれることがあるため、庭での切り作業には注意が必要です。
Actinidia|vine|マタタビやキウイフルーツの仲間。枝がつる状に伸び、雌雄の株が分かれる種類が多くあります。
Enkianthus|after|ドウダンツツジの仲間。つり鐘形の花を付け、秋に色付く種類があります。
Neolitsea|evergreen|シロダモの仲間。葉の裏が白っぽく見える種類があり、新葉と成熟葉で見た目が変わります。
Aralia|light|タラノキの仲間。大きな複葉や小花がまとまって咲く花序が見られ、とげを持つ種類があります。
Tilia|light|シナノキの仲間。ハート形に近い葉や、細長い苞の付いた花・実が見分けの手がかりです。
Sorbus|light|ナナカマドの仲間。小花が集まって咲き、秋に赤や橙色の実を付ける種類があります。
Styrax|after|エゴノキの仲間。白い花を下向きに付ける種類があり、枝に垂れる実も観察できます。
Corylopsis|after|トサミズキの仲間。春に淡い黄色の花が穂状に垂れ下がります。
Hamamelis|after|マンサクの仲間。細長いリボンのような花びらが特徴です。
Pyrus|fruit|ナシの仲間。春の白い花を楽しめ、果実の形や食味は種や品種によります。
Celastrus|vine|ツルウメモドキの仲間。木質のつるを伸ばし、熟すと割れる実が見どころの種類があります。
Parthenocissus|vine|ツタの仲間。巻きひげなどで壁面を上り、秋の葉色を楽しめるものがあります。
Wisteria|vine|フジの仲間。枝がつる状に伸び、花が長い房になって垂れます。
Cryptomeria|conifer|スギの仲間。小さく先のとがった葉が枝を覆い、まっすぐ伸びる幹が目立ちます。
Chamaecyparis|conifer|ヒノキやサワラの仲間。葉が平たい枝先に重なり、葉裏の模様が見分けの手がかりです。
Lagerstroemia|late|サルスベリの仲間。なめらかな樹皮と夏の花が見どころです。
Prunus|after|ウメやサクラ類の仲間。花を観賞するタイプと果実を収穫するタイプで剪定の扱いが異なります。
Syringa|after|ライラックの仲間。春に小花が房になって咲き、芳香のある種類があります。
Ophiopogon|cover|ジャノヒゲの仲間。細い葉が株元から伸び、庭の縁取りや地被に使われます。
Zoysia|cover|シバの仲間。地表をはう茎で広がり、芝生に使われるイネ科の多年草です。
Trachelospermum|vine|テイカカズラの仲間。茎を伸ばして地面や壁を覆い、花を楽しめる種類もあります。
`.trim().split('\n').map(row => {
    const [genus, schedule, description] = row.split('|');
    return [genus, {schedule, description}];
  }));
  const habitSchedules = Object.fromEntries(Object.entries({
    light: 'Celtis Machilus Meliosma Crataegus Morus Albizia Ulmus Aesculus Maackia Phellodendron Broussonetia Populus Stewartia Robinia Corylus Fagus Zelkova Cercidiphyllum Aphananthe Melia Liriodendron Styphonolobium Castanea Gleditsia Kalopanax Pistacia Sapindus Tamarix Eucalyptus Amelanchier',
    evergreen: 'Castanopsis Lithocarpus Photinia Litsea Distylium Myrsine Skimmia Morella Ternstroemia Dendropanax Daphniphyllum Laurus Cleyera Elaeocarpus Rhaphiolepis Nandina Aucuba Sarcandra Buxus Illicium Schima Myrtus Acca',
    conifer: 'Tsuga Sciadopitys Podocarpus Torreya Taxus Platycladus Cedrus Larix Metasequoia Taxodium Cupressus Thuja',
    after: 'Itea Chimonanthus Pieris Gardenia Forsythia Kerria Rhodotypos Philadelphus Loropetalum Cercis Chaenomeles Edgeworthia Stachyurus',
    late: 'Clerodendrum Clethra Linnaea',
    mixed: 'Acacia Sophora Jasminum Fatsia Nerium Serissa Punica Pyracantha Melaleuca Salvia Lavandula',
    vine: 'Akebia Schisandra Hedera Kadsura Muehlenbeckia',
    fruit: 'Amygdalus Eriobotrya Olea',
    cover: 'Liriope Pachysandra Farfugium Hosta Heuchera Ajuga Sedum Phyla Phlox Dichondra Lysimachia',
  }).flatMap(([schedule, names]) => names.split(' ').map(name => [name, schedule])));
  const habits = {
    light: '庭では株が育ったときの広がりを見込んで植え付け場所を選び、葉や枝ぶりを観賞します。',
    evergreen: '葉を観賞する場合は、枝先を揃えすぎず、葉の付き方や株の広がりに合わせて手入れします。',
    conifer: '立ち上がる枝や広がる枝の付き方を観察すると樹形の違いが分かります。周囲に枝が伸びる余地を取ります。',
    after: '花が見どころの種類です。開花する枝を残し、花の位置や枝の伸び方を確認して育てます。',
    late: '花と枝の伸び方が見どころです。毎年の伸び方を見て仕立てます。',
    mixed: '葉・枝・花や実が見分けの手がかりです。成長後の大きさと株の姿を確認して植え付け場所を選びます。',
    vine: 'つるや長く伸びる茎を観賞する種類です。広がる範囲を見ながら支柱や誘引先を決めます。',
    fruit: '花や実が見どころです。実を楽しむ場合は日当たりと枝の混み具合を確認します。',
    cover: '地面や植え込みの縁を覆ったり、株姿を楽しんだりする植物です。広がる範囲や古葉の傷みを見ながら手入れします。',
  };
  const genusTraits = Object.fromEntries(`Celtis|エノキの仲間。葉の基部から伸びる太い脈や、小さな丸い実が見分けの手がかりです。
Machilus|タブノキの仲間。厚みのある葉が枝先に集まり、赤みを帯びる新芽を持つ種類があります。
Meliosma|アワブキの仲間。葉の形は種類によって異なり、小さい花が枝分かれした花序に付きます。
Crataegus|サンザシの仲間。花や赤い実を観賞でき、とげを持つ種類があります。
Morus|クワの仲間。切れ込みの深さが異なる葉を付け、熟した実が黒紫色になる種類があります。
Albizia|ネムノキの仲間。羽状の細かな葉と、糸のような雄しべが目立つ花が特徴です。
Ulmus|ニレの仲間。葉の付け根が左右非対称になりやすく、翼のある実を付けます。
Aesculus|トチノキの仲間。手のひら状に広がる複葉と、枝先に立ち上がる花の房が特徴です。
Clerodendrum|クサギの仲間。筒形の花を付けるものが多く、花後の実と萼の色も見どころになる種類があります。
Populus|ハコヤナギの仲間。成長が速い種類があり、春に垂れる花穂が見られます。
Photinia|カナメモチの仲間。新葉が赤くなる種類や品種は、生垣にも使われます。
Distylium|イスノキの仲間。小ぶりの葉と細い枝を持ち、庭木や生垣に使われる種類があります。
Castanopsis|シイの仲間。厚みのある葉を付け、殻斗に包まれた実ができます。
Lithocarpus|マテバシイの仲間。細長く厚い葉のものが多く、どんぐりを付けます。
Litsea|ハマビワなどの仲間。葉の付き方や小さな花のまとまりが観察できます。
Myrsine|タイミンタチバナの仲間。厚めの葉を付け、小花や実が枝に沿って並ぶ種類があります。
Stewartia|ナツツバキの仲間。白い花や、樹皮がはがれて現れる模様が見どころです。
Acacia|アカシアの仲間。黄色い小花が房になって見えるものがあり、葉の形は種類で大きく違います。
Jasminum|ソケイやジャスミンの仲間。つる状に枝が伸びる種類や、芳香のある花を付ける種類があります。
Sophora|クララなどの仲間。蝶のような形の花を付けるマメ科の植物で、草本や低木があります。
Illicium|シキミの仲間。香りのある葉や多数の花被片を持つ花が見分けの手がかりです。
Broussonetia|コウゾの仲間。葉の形に変化があり、枝の樹皮は和紙の材料として使われる種類があります。
Itea|ズイナの仲間。小さな花が細長い穂になって咲く種類があります。
Fagus|ブナの仲間。薄く幅のある葉を付け、秋に葉が色付きます。
Zelkova|ケヤキの仲間。細かな枝が広がる枝ぶりと、葉の縁の鋸歯が特徴です。
Nandina|ナンテンの仲間。細い幹が株立ちになり、晩秋以降の赤い実が見どころです。
Aucuba|アオキの仲間。日陰でも育ちやすい常緑低木で、斑入りの葉や雌株の実を楽しめます。
Laurus|ゲッケイジュの仲間。厚みのある芳香葉を付ける常緑樹です。
Akebia|アケビの仲間。小葉を持つつる性植物で、熟すと割れる形の実を付ける種類があります。
Pyracantha|トキワサンザシの仲間。鋭いとげを持ち、秋から冬の房状の実が見どころです。
Buxus|ツゲの仲間。細かい葉が密につくタイプは、生垣や刈り込み仕立てに向きます。
Hedera|キヅタの仲間。気根で壁や木に付着し、地表を覆うようにも伸びます。
Tsuga|ツガの仲間。短めの針葉と、枝から垂れる小さな球果が見分けの手がかりです。
Metasequoia|秋に葉が褐色になって落ちる針葉樹の仲間。細い葉が向かい合って枝に並びます。
Taxodium|ラクウショウの仲間。落葉性の針葉樹で、湿地では地面から根が突き出すことがあります。
Cupressus|イトスギの仲間。うろこ状の葉が重なり、葉色や樹形に園芸品種ごとの違いがあります。
Thuja|ニオイヒバの仲間。平らな小枝にうろこ状の葉が重なり、円すい形に育つ品種があります。
Eucalyptus|ユーカリの仲間。葉に香りがある種類が多く、若木と成木で葉の形が異なる種類もあります。
Fatsia|ヤツデの仲間。手のひら状に大きく切れ込む葉と、丸くまとまる花が目立ちます。
Phyla|地面をはうように茎が伸びる地被植物の仲間。小花をまとまって咲かせます。
Hosta|ギボウシの仲間。大きさや葉色が多彩で、夏に葉の上へ花茎を伸ばします。
Heuchera|ヒューケラの仲間。幅広い葉色の園芸品種があり、細い花茎に小花が付きます。
Liriope|ヤブランの仲間。細長い葉が株元に集まり、花が穂状に付きます。
`.trim().split('\n').map(row => row.split('|')));
  const species = Object.fromEntries(`
シマトネリコ|春の冷え込みが収まった頃|冬に傷んだ枝と混み合う枝を軽く間引きます。株立ちは幹ごとの高さに変化を残します。|小葉が細かく、風に揺れる軽やかな葉が特徴の常緑〜半常緑樹。株立ちで植えられることも多い庭木です。|evergreen
オリーブ|晩冬〜早春、強い霜が落ち着いた頃|内向きの枝やひこばえを整理し、日が入るよう少し透かします。収穫を狙う場合は前年に伸びた枝を残します。|細長い銀緑色の葉を持つ常緑樹。品種によって結実に別の品種が役立ちます。|light
ソヨゴ|春の芽吹き前後に軽く|不要な枝を付け根から整理します。赤い実を楽しむ場合は雌株の結果枝を残します。|葉の縁が波打つ常緑樹。雌株は条件がそろうと赤い実を付けます。|evergreen
イロハモミジ|夏の終わり〜初秋に軽く|交差枝を少し透かします。春の芽吹き前後は樹液が流れやすく、太枝の剪定は控えます。|手のひら状に深く切れ込んだ葉と秋の紅葉が特徴の落葉樹。|light
キンモクセイ|秋の花後の軽い整枝、または寒さが和らいだ春|花を付ける枝を残しながら間引きます。開花直前の刈り込みは花芽を落としやすくなります。|秋に橙色の小花をまとまってつけ、強い芳香がある常緑樹です。|evergreen
アオダモ|晩冬〜芽吹き前に必要な枝だけ|自然な株姿を生かし、内側で重なる枝や枯れ枝を間引きます。|小葉を複数持つ落葉樹で、春に白い小花をまとまって付けます。|light
ヤマボウシ|晩冬〜芽吹き前。花後は軽い整枝のみ|混み合う枝を少し間引きます。秋の実を見たい場合は花後に結果枝を切らないようにします。|初夏に花を囲む白っぽい苞が目立ち、熟した赤い集合果も見どころです。|light
ハナミズキ|晩冬〜芽吹き前に軽く|花芽を見ながら枯れ枝や交差枝を整理します。大きく切り詰めるより樹形を生かします。|春に白や桃色の苞が目立つ落葉樹。赤い実や秋の葉色も楽しめます。|light
マサキ|春〜初夏、新梢が揃ってから|生垣は伸びた分を軽く刈りそろえ、枝葉の混みすぎを抑えます。|厚みとつやのある葉の常緑低木。斑入り品種もあり、生垣に使われます。|evergreen
アジサイ/ガクアジサイ|花後の早いうちに花がらを整理|花房の下の元気な芽を残します。古い枝に花を付けるタイプは、秋以降の一律の切り戻しで翌年の花が減ります。|初夏に小花が集まって咲く落葉低木。アジサイでは丸い花房、ガクアジサイでは周囲を装飾花が縁取る花房が見られます。|hydrangea
アナベル/ノリウツギ|晩冬〜早春の芽吹き前|その年に伸びる枝に花を付けます。株の大きさに応じて枝を整理し、古枝や弱い枝を間引きます。|その年に伸びた枝に花を付けるアジサイの仲間。アナベルは球形、ノリウツギは円すい形の花房が目立ちます。|hydrangea
カシワバアジサイ|花後に軽く。大きな切り戻しは控えめに|枝先の花芽を残すため、花がらと傷んだ枝を中心に整理します。|カシワに似た切れ込みのある葉と、円すい形の花房が特徴です。|hydrangea
サザンカ/ツバキ|それぞれの花が終わった後|混み合う枝を少し間引きます。開花前の刈り込みは、花芽も切り取ることがあります。|つやのある葉を持つ常緑花木。サザンカは秋〜冬、ツバキは品種により冬〜春を中心に咲きます。|evergreen
クロマツ/アカマツ|春のみどり摘み、秋の古葉整理が目安|仕立てた庭木の場合に行います。自然樹形は軽い整枝を基本にし、葉のない古枝への強い切り戻しは控えます。|針葉が二本ずつ束になるマツ。クロマツは濃く硬めの葉、アカマツは赤みを帯びた樹皮が見分けの手がかりです。|pine
ゴヨウマツ|春〜初夏に芽を確認しながら軽く|枝を一度に詰めすぎず、芽や葉を残します。芽の扱いはクロマツと同じように考えず、樹勢に合わせます。|針葉が五本ずつ束になるマツ。細かい葉と整った枝ぶりが観賞されます。|pine
ウメ|花を楽しむ庭木は花後に軽く|花が終わってから込み枝を整えます。収穫を目的にする場合は、残す枝や剪定時期を実ウメの仕立て方に合わせます。|葉に先立って香りのある花を咲かせる落葉樹。品種によって花や果実を楽しみます。|after
スモモ|若木は春、成木は夏の生育中が目安|枝を透かして採光を確保します。病気が入るリスクを抑えるため、冬の大きな剪定は避けます。|春に白い花を咲かせ、夏を中心に果実が熟す落葉果樹です。|stone
サクランボ|収穫後の夏、乾いた日に軽く|混み合う枝を少し間引き、実が付く短枝を残します。太枝を一度に切る作業は控えます。|サクラの仲間の果樹。春に花が咲き、条件がそろうと初夏に果実が熟します。|cherry
サルスベリ|晩冬〜早春の芽吹き前|その年に伸びる枝に開花します。自然樹形を保つなら、枯れ枝や交差枝を間引く程度にします。|滑らかな樹皮と、夏にまとまって咲く細かな花が特徴の落葉樹です。|late
ムクゲ/フヨウ|晩冬〜早春の芽吹き前|その年に伸びる枝に花が付きます。弱い枝や混み合う枝を整理します。|夏から秋にかけて大きな花を見せる落葉性の花木。ムクゲは枝が立ちやすく、フヨウは大きな葉を付けます。|late
コブシ/ハクモクレン|花後、必要な枝だけ|花後に交差枝や傷んだ枝を少し整理します。太枝をまとめて切り詰めず、樹形を生かして育てます。|春に葉が出る前、白い花が目立つ落葉樹。ハクモクレンの花は上向きの杯形になりやすいです。|after
リンゴ/ナシ|落葉後〜芽吹き前。誘引した仕立ては夏にも調整|短い結果枝を残し、重なった枝を間引きます。仕立て方によって夏の管理が変わります。|春に白や淡い色の花を咲かせる落葉果樹。品種や栽培方法によって熟期や果実の形が異なります。|fruit
カキ|落葉後〜芽吹き前|前年に伸びた枝の先端側に花芽が付くため、新しい枝を一律に詰めないようにします。|秋の橙色の果実が特徴の落葉果樹。品種には甘柿と渋柿があります。|fruit
ブドウ|落葉後の休眠期。暖地では年明け早めが目安|春先に樹液が動き始める前に済ませます。残す芽の数は品種や仕立て方に合わせます。|巻きひげを持つ落葉性のつる植物。棚などに誘引すると枝や果房を管理しやすくなります。|fruit
ブルーベリー|晩冬〜芽吹き前に軽く|鉛筆より細い弱い枝や古い枝を整理し、花芽の付いた枝を残します。若い株は切りすぎないようにします。|つぼ形の花と青〜黒紫色の実が特徴の果樹。系統によって暑さや寒さへの適性が異なります。|fruit
ローズマリー/ラベンダー|主な花が終わった後に軽く|葉の付いた部分で枝先を整えます。葉や芽がない木質部まで一度に切り戻さないようにします。|葉に香りがあるシソ科の植物。日当たりと水はけを確保し、蒸れを抑えて育てます。|evergreen
シャクナゲ|花後に花がらや枯れ枝を軽く整理|花房の根元の新芽を傷めないようにし、強い切り戻しは控えます。|ツツジ属の仲間。まとまって咲く花房や厚めの葉が見どころです。|evergreen
オオムラサキツツジ|花が終わった直後|翌年の花芽ができる前に伸びすぎた枝を軽く整えます。夏以降の深い刈り込みは翌春の花を減らします。|大きな紫紅色の花が目立つツツジ。公園や生垣にも見られます。|after
バラ|一季咲きは花後を中心に。四季咲きの木立性は晩冬にも整える|古い枝や混み合う枝を整理します。つるバラは仕立て方によって切る時期が変わるため、先に品種と開花習性を確認します。|花形、色、香りに品種ごとの違いが大きく、木立ち性と長い枝を伸ばすタイプがあります。|rose
ラズベリー|夏実の品種は収穫後。秋実を一度収穫する仕立ては晩冬|夏実の品種では実を付け終えた枝を株元から除き、若い枝を残します。秋実の品種は収穫回数によって剪定の仕方を変えます。|小さな粒が集まった実を付けるキイチゴの仲間。品種ごとに夏実、秋実など収穫期が違います。|bramble
ノシバ/コウライシバ|春〜秋、伸びに合わせて芝刈り|休眠中は通常の芝刈りを減らします。伸ばしすぎた芝は一度に低く刈り込まず、数回に分けます。|地表をはって広がる暖地型の芝。生育期に緑になり、寒い時期は葉が褐色になります。|groups
`.trim().split('\n').flatMap(row => {
    const [names, timing, method, description, source] = row.split('|');
    return names.split('/').map(name => [name, {timing, method, description, source, scope: '樹種・園芸名別の目安'}]);
  }));

  globalThis.catalogCare = ([name, scientific, family], category, existingDescription) => {
    if (Object.hasOwn(species, name)) {
      const plant = species[name];
      return {...plant, url: sources[plant.source]};
    }
    const genus = scientific.split(' ')[0] || aliases[name];
    const profile = Object.hasOwn(genera, genus) ? genera[genus] : undefined;
    const byCategory = {'常緑広葉樹': 'evergreen', '落葉広葉樹': 'light', '針葉樹・コニファー': 'conifer', '下草・グランドカバー': 'cover', '果樹': 'fruit'};
    const knownHabit = Object.hasOwn(habitSchedules, genus) ? habitSchedules[genus] : undefined;
    let schedule = profile?.schedule || byCategory[category] || knownHabit || 'mixed';
    // Habits matter when a genus contains significantly different kinds of plants.
    if (genus === 'Quercus' && category === '常緑広葉樹') schedule = 'evergreen';
    if (['Olea', 'Eriobotrya', 'Machilus', 'Eucalyptus'].includes(genus)) schedule = 'evergreen';
    if (genus === 'Actinidia' && name === 'キウイフルーツ') schedule = 'fruit';
    if (['Larix', 'Metasequoia', 'Taxodium'].includes(genus)) schedule = 'light';
    if (['アマチャ', 'アマギアマチャ', 'エゾアジサイ'].includes(name)) schedule = 'after';
    if (genus === 'Toxicodendron') {
      return {
        description: profile.description,
        timing: '自分で切る前に樹種を確認',
        method: 'かぶれを起こす樹液に触れないよう、剪定が必要な場合は造園業者に樹種と作業内容を伝えて相談します。',
        scope: 'ウルシ属の手入れ',
        url: sources.groups,
      };
    }
    if (genus === 'Wisteria') {
      return {
        description: profile.description,
        timing: '夏の花後に伸びたつるを整え、落葉後の冬に再調整',
        method: '骨格になる枝を残し、長く伸びた脇枝を整えます。花芽や誘引する枝を確認してから切ります。',
        scope: '属に基づく手入れの目安',
        url: sources.wisteria,
      };
    }
    const [timing, method] = schedules[schedule];
    const description = existingDescription || profile?.description || genusTraits[genus] ||
      (family ? family + 'の植物です。' : '') + habits[schedule];
    return {
      description,
      timing,
      method,
      scope: profile ? '属に基づく手入れの目安' : '樹形・用途に基づく手入れの目安',
      url: sources[schedule] || (schedule === 'sap' ? sources.light : schedule === 'citrus' ? sources.fruit : sources.groups),
    };
  };
})();
