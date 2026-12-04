// 2025 ordering catalog prices, retained as dated examples for matching stock only.
export const nurseryPrices = new Map([
  ['コブシ', ['樹高1.0m', 1353]],
  ['ナツツバキ', ['樹高0.5m', 1232]],
  ['ヒメシャラ', ['樹高0.5m', 1232]],
  ['ネムノキ', ['樹高1.0m', 1232]],
  ['ヤマボウシ', ['白花・紅花、樹高1.0m', 1353]],
  ['ドウダンツツジ', ['白花、樹高0.5m', 1232]],
  ['サラサドウダン', ['樹高0.5m', 1232]],
  ['ハマナス', ['樹高0.5m', 1232]],
  ['ハナミズキ', ['白花・赤花、樹高0.5m', 1232]],
  ['サツキ', ['樹高0.3m', 1232]],
  ['ウメ', ['花梅の紅花・白花、樹高1.0m', 1232]],
  ['サルナシ', ['自根、1年苗・特等', 1595]],
  ['ミツバアケビ', ['実生、1年苗・特等', 1716]],
  ['ラズベリー', ['自根、2年苗・特等', 1848]],
  ['ブラックベリー', ['自根、2年苗・特等', 1848]],
]);
export const nurseryPriceSource = 'https://iwatechuoh-shizai.nd-agri.jp/html/user_data/iwatechuoh/contents/2025%EF%BC%B7%EF%BC%A5%EF%BC%A2%E6%8E%B2%E8%BC%89%E7%94%A8%E6%9E%9C%E6%A8%B9%E8%8B%97%E6%9C%A8%E4%B8%80%E8%A6%A7.pdf#page=8';

export const retailPriceExamples = new Map([
  ['ソヨゴ', ['雌株の株立ち苗の掲載例は、ポット苗が税込4,378円、根巻き大苗が税込17,380円。確認時はどちらも売り切れでした。', 'https://www.hanahiroba.com/p/search?keyword=%E3%82%BD%E3%83%A8%E3%82%B4']],
  ['シマトネリコ', ['樹高1.9m超の株立ち根巻き苗の掲載例は、通常税込10,890円。大型配送の料金と配送エリアは販売先へご確認ください。', 'https://www.hanahiroba.com/c/gr2997/0000008688/0000010194/niwaki_shimatoneriko_nemaki']]
]);

export const pestSource = 'https://www.env.go.jp/water/dojo/noyaku/hisan_risk/hyoka_kentou/01/ref03-3.pdf#page=15';
const pine = ['マツカレハ', '5〜9月', '芽や針葉にまとまった食害が出ます。幼虫の毛に触れず、枝先の被害範囲を確認して相談します。'];
const camellia = ['チャドクガ', '4〜10月', '幼虫が集まって葉を食べます。幼虫や抜け殻に毒毛が残るため、触れずに作業を中断します。'];
const webworm = ['アメリカシロヒトリ', '6〜10月', '糸でつづられた葉の集まりが目印です。手の届く範囲で初期の巣網を確認し、高所や広範囲は業者に相談します。'];
const azalea = ['ツツジグンバイ', '4〜10月', '吸汁が進むと葉色が薄く見えるため、葉の裏側も観察し、虫を確認してから対処を選びます。'];
export const plantPests = new Map([
  ['クロマツ', pine], ['アカマツ', pine],
  ['ツバキ', camellia], ['サザンカ', camellia], ['チャノキ', camellia],
  ['ハナミズキ', webworm],
  ['オオムラサキツツジ', azalea], ['サツキ', azalea],
  ['クチナシ', ['オオスカシバ', '6〜9月', '葉を食べる幼虫です。食べ跡の近くに幼虫がいるかを先に調べ、少数なら物理的に除去できるか検討します。']],
  ['イロハモミジ', ['モミジワタカイガラムシ', '5月下旬〜6月下旬（ふ化の目安）', '枝に綿状の卵のうや、固着した成虫がないか調べます。少数なら枝を傷つけない方法での除去を検討します。']],
]);
