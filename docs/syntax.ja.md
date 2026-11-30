# 対応構文

[English](syntax.md)

inkstream は独自の **Mintlify 風** 構文を扱います。Mintlify や MDX の互換パーサーではありません。行単位の正規化と `html` ノードの AST 変換でタグを組み立てます。この表にない構文は、現在表示できても動作保証の対象外です。

| 状態 | 意味 |
| --- | --- |
| **対応** | テスト済み。動作変更は破壊的変更として扱います。 |
| **一部対応** | 条件付きで動作します。制限は備考に記載します。 |
| **非対応** | 動作しません。通常は元の文字列が表示され、vfile に警告が残ります。 |

この表は `normalizeInkstreamMarkdown` と `inkstreamRemarkPlugins` を組み合わせた標準パイプラインを対象とし、[`tests/syntax-matrix.test.ts`](../tests/syntax-matrix.test.ts) で確認しています。編集できる実例は [`site/examples/`](../site/examples/) と [`site/examples/ja/`](../site/examples/ja/) にあります。

## 構文プロファイル

`syntax` で文書の記法を選びます。以下の対応表は、別途指定がない限り
既定の `all` を対象にしています。

| プロファイル | 用途 | 有効になる機能 | 展開しないもの |
| --- | --- | --- | --- |
| `all`（既定） | Inkstream のコンポーネントを使う文書 | CommonMark、GFM、数式、Zenn のメッセージ・詳細、Mintlify 風タグ、Frame、Tabs、quiz・chart・tree フェンス | Zenn 固有のインライン脚注と外部埋め込み一式には `zenn` が必要 |
| `zenn` | Zenn 向けの記事 | CommonMark、GFM、数式、メッセージ・詳細、インライン脚注、外部埋め込み、画像サイズ・キャプション、ソース内改行 | Mintlify と Generative UI のタグ、quiz・chart・tree フェンス |
| `basic` | 標準的な Markdown 文書 | CommonMark、通常のリンク・画像、ソースを表示するコードフェンス | GFM の表・タスク・取り消し線、数式、ディレクティブ、コンポーネントタグ、専用フェンスの表示 |

`all` は従来の複合パイプラインを維持する設定で、Zenn 固有の挙動すべてを
含むわけではありません。`generativeUi` は `all` に追加するオプションです。
`basic` や `zenn` で UI タグを有効にするものではありません。
React の `html-embed` は `all` と `zenn` で表示し、`basic` ではコードのままです。
Zenn や MDX の完全互換を保証する設定ではありません。

```tsx
<InkstreamMarkdown syntax="zenn">{article}</InkstreamMarkdown>
<InkstreamMarkdown syntax="basic">{plainMarkdown}</InkstreamMarkdown>
<InkstreamMarkdown generativeUi>{generatedMarkdown}</InkstreamMarkdown>
```

独自パイプラインでは、正規化とプラグインに同じ設定を渡します。

```ts
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import {
  normalizeInkstreamMarkdown,
  createInkstreamRemarkPlugins,
  extractPlainText,
  extractMarkdownHeadings,
} from '@catatsumuri/inkstream';

const options = { syntax: 'zenn' } as const;
const source = normalizeInkstreamMarkdown(article, options);
const processor = unified().use(remarkParse).use(createInkstreamRemarkPlugins(options));
const tree = processor.runSync(processor.parse(source));
const text = extractPlainText(article, options);
const headings = extractMarkdownHeadings(article, 'article-', options);
```

```sh
npx inkstream render article.md --syntax=zenn
npx inkstream text article.md --syntax=zenn
npx inkstream headings article.md --syntax=zenn --json
```

`inkstreamRemarkPlugins` 定数は既定の `all` 用です。プロファイルを指定する場合は
`createInkstreamRemarkPlugins` を使います。テキストと見出しの抽出には、React の
描画結果ではなく元の Markdown を渡します。

### Zenn 固有の挙動

`zenn` では `文章^[インラインの脚注]` を脚注に変換し、通常のソース内改行を
表示に反映します。HTML コメントを除去し、`<br>` を改行に変換します。
GFM のタスクリストはチェック状態を保持します。このプロファイルでの Mermaid の
上限は 2,000 文字・`&` のチェーン演算子 10 個です。

外部埋め込みは独立した段落に記述します。

| ディレクティブ | 入力 |
| --- | --- |
| `@[card](URL)` | HTTP(S) のページ URL。メタデータ付き表示にはアプリの `ogpEndpoint` が必要 |
| `@[youtube](ID_OR_URL)` | YouTube 動画 ID または対応する動画 URL |
| `@[github](URL)` | GitHub ファイル URL。行指定フラグメントも利用可 |
| `@[gist](URL)` | 公開 Gist の URL。任意で `?file=ファイル名` を指定 |
| `@[tweet](URL)` | X/Twitter の投稿 URL。URL 単独でも利用可 |
| `@[slideshare](KEY)` / `@[speakerdeck](ID)` | 埋め込みキー / プレイヤー ID。SpeakerDeck は `?slide=N` も指定可 |
| `@[codepen](URL)` / `@[jsfiddle](URL)` | 各サービスのプロジェクト URL |
| `@[codesandbox](URL)` | CodeSandbox の `/embed/` URL |
| `@[stackblitz](URL)` | StackBlitz の `/edit/` または `/github/` URL |
| `@[figma](URL)` / `@[blueprintue](URL)` / `@[docswell](URL)` | 対応する共有・表示用 URL |

許可したサービスのオリジンと URL 形式を検証し、不正な指定は文字列のまま残します。
表示可否・アクセス制限・通信は各サービスに依存します。Gist は GitHub の公開 API
から取得します。任意の iframe URL を埋め込む機能ではありません。

## Markdown の基本構文

| 構文 | 状態 | 備考 |
| --- | --- | --- |
| CommonMark | 対応 | `remark-parse` を使用。 |
| GFM（表、タスクリスト、取り消し線、自動リンク） | 対応 | `remark-gfm` を使用。取り消し線は `~~` が必要で、単独の `~` は使えません。 |
| `09:12`、`10:00` などの時刻 | 対応 | `remark-directive` がコロン付きの構文として解析する場合も、時刻を文字列として保持します。 |
| 明示的な見出し ID `## Title {#custom-id}` | 対応 | React の見出しレンダラーで適用されます。コアパイプラインと `inkstream render` では `{#id}` が文字列として残ります。 |
| Wiki リンク `[[path]]`、`[[path\|label]]` | 一部対応 | `resolveWikilink` を渡した場合のみ変換します。未指定なら文字列のままです。 |

## コールアウト

以下の構文はいずれも `aside.msg` に正規化されます。

| 構文 | 状態 | 備考 |
| --- | --- | --- |
| Mintlify 風の `<Note>` `<Tip>` `<Info>` `<Warning>` `<Check>` | 対応 | ブロック、単一行（`<Note>text</Note>`）、入れ子に対応。 |
| Zenn の `:::message` / `:::message alert` | 対応 | |
| Zenn の `:::details Title` | 対応 | `<details>` として表示。 |
| GitHub アラート `> [!NOTE]` `[!TIP]` `[!IMPORTANT]` `[!WARNING]` `[!CAUTION]` | 対応 | `WARNING` と `CAUTION` は共通の `alert` 表示。 |

## Mintlify 風コンポーネント

ブロックタグ: `Card`、`CardGroup`、`Columns`、`Tabs`、`Tab`、`Accordion`、`AccordionGroup`、`Expandable`、`Steps`、`Step`、`ResponseField`、`ParamField`、`CodeGroup`、`Update`、`Tree`、`Frame`（上記のコールアウトも含む）。インラインタグ: `Badge`、`Tooltip`。タグ名と属性名は `/advanced` の `MINTLIFY_*` 定数で定義しています。

| 構文 | 状態 | 備考 |
| --- | --- | --- |
| 開始・終了タグを独立した行に置くブロックタグ | 対応 | 入れ子の深さに制限はありません。 |
| 単一行の `<Card>text</Card>` | 対応 | 行全体が一組のタグである場合。 |
| 自己終了タグ `<Card title="a" />` | 対応 | |
| 文中の `Badge` / `Tooltip` | 対応 | |
| `name="value"` 形式の属性 | 対応 | `hProperties` に渡る属性名は許可リストに限ります。解析済み属性の全体はノードに残ります。 |
| 配列属性 `tags={["A", "B"]}` | 対応 | `tags="A,B"` に変換します。 |
| 引用符付き属性値の文字参照（`&#x22;`、`&quot;`） | 対応 | 1 回だけ復号します。波括弧内の文字列リテラル `{"..."}` は復号しません。 |
| `<Frame caption="..." hint="...">` | 対応 | React では枠付きの `figure`。caption はインライン Markdown、hint は枠の前のプレーンテキスト |
| `<Expandable title="..." defaultOpen>` | 対応 | `<details>` を表示します。`ParamField` 内などに入れ子にもできます。 |
| その他の JSX 式属性 `title={"x"}` | 非対応 | タグを認識しません。終了タグには警告が出ます。 |
| 複数行にまたがる開始タグ | 対応 | 既知のブロックタグが対象。属性値は各行で完結させ、開始タグの内部に空行を入れません。 |
| 引用符付き属性値内の `>`（`type="map<string, X>"`） | 対応 | 引用符を考慮して解析します。タグ自体は単一行に限ります。 |
| 未知のタグ名 `<Foo>` | 非対応 | 生 HTML のまま残り、警告が出ます。 |
| 閉じていないタグ | 対応 | 親ノードの末尾で自動的に閉じ、警告を出します。 |
| 対応する開始タグのない終了タグ | 対応 | 文字列として残り、警告を出します。 |
| 空の `>` 行で区切った引用内のタグ | 対応 | |
| 区切りのない引用内のタグ（`> <Note>` / `> text`） | 非対応 | 生 HTML として残り、警告が出ます。 |
| リスト項目内のタグ | 対応 | 項目の本文位置まで字下げし、タグ前に空行を置きます。`Tab` / `Step` 内のフェンスも項目内に残ります。 |
| `<Tree><Tree.Folder>…</Tree>` | 対応 | ` ```tree ` と同じノードに変換します。 |
| MDX の `import`/`export`、`{式}`、`{/* コメント */}`、JSX フラグメント | 非対応 | 文字列として残ります。 |
| 標準 Mintlify プロファイルのコンポーネント別属性スキーマ | 非対応 | 共通の許可リストを使用します。静的 Generative UI プロファイルは限定された属性スキーマを持ちます。 |

## Generative UI（オプトイン）

React レンダラーの `generativeUi` prop を有効にすると、UIタグを使えます。既定値は `false` で、標準パイプラインでは新タグを有効にしません。独自パイプラインでは `normalizeGenerativeUiMarkdown` と `generativeUiRemarkPlugins` を組み合わせるか、`createInkstreamRemarkPlugins({ generativeUi: true })` と `normalizeInkstreamMarkdown(source, { generativeUi: true })` を使用します。

| タグ | 属性 | 備考 |
| --- | --- | --- |
| `Box` | `padding="0"`〜`"8"` | 1 単位は 0.25rem です。 |
| `Row`、`Column` | `align="start|center|end|stretch|baseline"`、`justify="start|center|end|between|around"`、`gap="0"`〜`"8"` | 値を検証します。 |
| `Icon` | `name` | 安全な小文字名のみ受け付けます。Lucide にない名前は表示しません。 |
| `Button` | `action`, `type` | アプリケーションへ操作イベントを通知します。識別子は英小文字で始まる最大64文字です。 |
| `Slider` | `id`、`label`、`min`、`max`、`step`、`default` | 数値入力です。`id`でアプリケーション管理の値と対応付けます。 |
| `Form` | `id`, `action` | 入力値を型付きでまとめてアプリへ通知 |
| `Input` | `id`, `label`, `default`, `placeholder` | 単一行テキスト入力。変更値は文字列。 |
| `Checkbox` | `id`、`label`、`default` | 真偽値入力です。`default`は`"true"`または`"false"`です。 |
| `Select` | `id`、`label`、`default` | 文字列入力です。1つ以上の`Option`を内包します。 |
| `Option` | `value` | Selectの選択肢です。値とラベルを持つブロックタグとして記述します。 |
| 既存の `Card`、`Badge` | 既存属性 | 新しい別名タグは追加しません。 |

```md
<Card title="セキュリティ診断">
  <Row align="center" gap="3">
    <Icon name="shield-check" />
    <Badge color="green">対応済み</Badge>
  </Row>
</Card>
```

対話タグの例:

```md
<Slider id="threshold" label="閾値" min="0" max="100" default="65" />

<Button action="refresh-report">レポートを更新</Button>

<Checkbox id="include-archived" label="過去の記録を含める" default="false" />

<Select id="period" label="期間" default="week">
  <Option value="day">
    日単位
  </Option>

  <Option value="week">
    週単位
  </Option>
</Select>
```

`generativeUiValues={{ threshold: value, "include-archived": false, period: "week" }}` で入力を制御し、`onGenerativeUiEvent`で`{ type: "change", id, value }`または`{ type: "action", action }`を受け取れます。変更値はSliderなら数値、Checkboxなら真偽値、Selectなら文字列です。制御入力の変更後は、アプリケーションの状態を`generativeUiValues`に渡してください。`action`がないボタンは無効になります。

表は GFM、グラフは既存の chart fence を使います。対話タグは生成された JavaScript を実行しません。`InkstreamMarkdown` の `onGenerativeUiEvent` と `generativeUiValues` props で、アプリケーションへイベント通知と値を受け渡せます。イベント通知は認可を行わないため、アプリケーション側で操作を許可し、認可してください。未許可の属性や不正な値は破棄し、vfile に診断を残します。

```xml
<Input id="query" label="検索条件" default="" placeholder="キーワード" />
```

`generativeUiValues.query` に文字列を指定すると外部制御になります（空文字列も有効）。未指定または別の型の場合は非制御となり、切り替え時は `default` に戻ります。変更時は `{ type: "change", id: "query", value: string }` を通知します。


### Form

```xml
<Form id="report-settings" action="apply-settings">
  <Input id="query" label="検索条件" />
  <Checkbox id="include-archived" label="過去の記録を含める" />
  <Button type="submit">適用</Button>
</Form>
```

送信時は `{ type: "submit", id, action, values }` を通知します。未操作の初期値と未選択Checkbox（`false`）も含み、Input・Selectは文字列、Sliderは数値、Checkboxは真偽値です。既存イベント型を網羅的に分岐するコードには `submit` 分岐を追加してください。

送信先URLや生成されたコードは実行しません。ページ遷移を抑止し、検証・認可・API通信はアプリが担当します。SSRからhydration完了までは操作を無効にします。同一Form内の入力ID重複は送信を拒否し、ネストしたFormは非表示、無効なID/actionのFormは操作不可になります。非表示入力は収集せず、空Formは空の値を通知します。

通常Buttonは従来のactionイベントを通知し、submit ButtonはFormのactionを使用します。Form外のsubmit Buttonは無効です。入力IDは文書内で一意にしてください。外部制御値は従来どおりIDで共有されます。自動収集は標準入力レンダラーが対象で、`components`で置き換えた入力は保証対象外です。Inkstreamをアプリの既存HTML form内に配置しないでください。


### Streaming

```tsx
<InkstreamMarkdown generativeUi streaming={isGenerating} onGenerativeUiEvent={handleUiEvent}>
  {generatedMarkdown}
</InkstreamMarkdown>
```

`streaming` は省略時 `false` です。アプリが生成開始時に `true`、完了時に `false` を渡します。生成中は標準のButton・Slider・Checkbox・Select・InputとForm送信を無効化し、action/change/submit通知を抑止します。Formの通常送信も抑止します。イベントの再送は行いません。UIのプレビューと外部制御値の更新は継続します。

切り替えによる再マウントや値リセットは行いません。ただし無効化時のフォーカス保持は保証しません。通常リンク・Tabs・Accordion・Quizは対象外です。カスタムレンダラーの操作と独自の副作用はアプリ側で制限してください。既存コールバック経由の通知は抑止されます。

生成完了はアプリが判断します。`false` は構文の妥当性や権限を保証せず、未閉鎖タグの補完など解析挙動は従来どおりです。既定の document モードは応答全体の完了を待ちます。ブロック単位の完成判定と表示更新の集約は、以下の追加オプションで指定できます。増分解析と途中挿入時の状態保持は提供しません。

入力IDが変わる位置では入力DOMを再作成し、別IDへの非制御値の移動を防ぎます。FormのID変更時も子の状態をリセットします。途中挿入や並べ替えでは既存入力が初期値に戻る場合があります。値を保持したい場合は一意なIDとアプリ側の `generativeUiValues` を使用してください。DOMの移動後のフォーカス保持は保証しません。


### Block completion

```tsx
<InkstreamMarkdown generativeUi streaming={isGenerating} streamingMode="block">
  {generatedMarkdown}
</InkstreamMarkdown>
```

`streamingMode` の既定値は `"document"`（応答全体の完了待ち）です。`"block"` を指定すると、生成中でも明示的な閉じタグまたは自己閉鎖タグで完成したUIを操作できます。内部のタグと祖先コンテナも完成している必要があります。EOFでの自動補完・別タグでの強制補完は完成と見なしません。閉じたFormが未閉鎖Card内にある場合も操作不可です。

完成したFormは後続の生成中も送信できます。アプリはaction・値の検証と認可を継続してください。`streaming=false` では従来のフォールバックを使用します。完成判定は対応タグの対応付けに限定され、スキーマ検証やMarkdown文書全体の確定を保証しません。自己閉鎖の入力は単独なら直ちに完成と見なされます。

完成状態はReact内部のASTメタデータで渡します。標準Markdownパイプラインと公開ASTの形は変わりません。これは完成済みASTの凍結・キャッシュ・増分解析ではなく、引き続き全体を再解析します。カスタムレンダラー独自の操作や副作用の制限はアプリ側で担当してください。


### Streaming update interval

```tsx
<InkstreamMarkdown generativeUi streaming={isGenerating} streamingMode="block" streamingUpdateInterval={50}>
  {generatedMarkdown}
</InkstreamMarkdown>
```

`streamingUpdateInterval` は生成テキストの表示更新をまとめる間隔（ms）です。既定値 `0` は即時更新です。生成中だけ適用し、連続更新でもタイマーを先送りしません。生成完了（`streaming=false`）時は最新の全文を直ちに表示します。開始時とSSRは現在の入力を表示します。負値・非有限値・タイマー上限を超える値は即時更新として扱います。

入力の外部制御値・イベント・操作制限は遅延させません。ブロック完成判定は表示中のスナップショットに基づきます。同じテキストではUI状態の更新による再解析を省略しますが、テキストやパーサー設定・カスタムレンダラーが変わると全体を再解析します。`components` と `resolveWikilink` は安定した参照を使うと再利用しやすくなります。これは増分解析ではありません。

リポジトリで `npm run benchmark:streaming` を実行すると、約1万・5万文字の文書で20回の状態更新とテキスト更新を計測できます。解析回数はwikilink resolver呼び出し、描画時間はReact Profilerで計測するローカルの参考値です。ブラウザーのフレーム時間や本番環境の速度は別途確認してください。

## 対応する HTML の一部

任意の生 HTML は有効にしません。以下の安全な形式のみ標準ノードに変換し、それ以外は文字列として残します。

| 構文 | 状態 | 備考 |
| --- | --- | --- |
| 空のアンカー `<a id="x" />`、`<a id="x"></a>`、`<a name="x"></a>` | 対応 | `[link](#x)` のリンク先になる `<span id="x">` を作ります。連続する行にも対応。`id` / `name` は安全な値のみ受け付けます（空白、引用符、`<>&=` は不可）。 |
| `<h1>`〜`<h6>` の見出し（単一行・複数行、任意の `id`） | 対応 | Markdown 見出しに変換し、表示・`extractMarkdownHeadings`・重複 ID の採番を揃えます。本文はインライン Markdown として解釈。`class`、`style`、イベント属性などは削除。許可外の ID は無視し、スラッグを使います。閉じタグがない、余分な文字がある、内部に空行がある場合は変換しません。 |
| `<a href="...">label</a>`（インライン・独立、任意の `title` / `target="_blank"`） | 対応 | Markdown リンクに変換します。`href` は http(s)、`mailto:`、相対パス、`#fragment` のみ許可。`target="_blank"` には `rel="noopener noreferrer"` を付けます。他の属性は削除し、JSX 式は評価しません。対応する終了タグが必要で、入れ子の `<a>` は不可。 |
| ラベルが空の `<a id="x" href="...">` | 非対応 | 文字列として残ります。 |
| `<img src="..." alt="..." width="100" height="56" />` | 対応 | Markdown 画像に変換します。`src` は http(s) または相対パスのみ。寸法は正の整数だけを保持します。`alt` と `title` を読み、その他の属性や JSX 式は無視します。インライン、独立した行、リンク内に対応。 |

## コードフェンスのコンポーネント

| フェンス | 状態 | 備考 |
| --- | --- | --- |
| ` ```tree ` | 対応 | インデント付きのリスト（インデントで入れ子にします。スペースもタブも可）、スラッシュ区切りのパス、または `tree` コマンド形式。形式不正なら警告を出し、通常のコードブロックとして残します。 |
| ` ```quiz ` | 対応 | `question:`、`A:` / `B:` など、`correct:`。任意で `hint:` / `explanation:`。形式不正なら警告してコードブロックとして残します。 |
| ` ```chart:bar `、` ```chart:radar ` | 対応 | `label: value` 形式の行。形式不正なら警告してコードブロックとして残します。 |
| ` ```mermaid ` | 対応 | React 側で表示します。`mermaid` は任意の peer dependency です。 |
| ` ```lang:filename `、` ```diff lang:filename ` | 対応 | コードのメタ情報を `metastring` としてレンダラーに渡します。 |

## Zenn の拡張

| 構文 | 状態 | 備考 |
| --- | --- | --- |
| `![alt](url =250x)` | 対応 | サイズを URL のクエリに記録し、`parseImageMetadata` で読み戻します。 |
| 画像の直下の `*caption*` 行 | 対応 | |
| `@[card](url)`、`@[github](url)` | 対応 | URL だけの行に変換してから埋め込みを処理します。 |
| その他の Zenn 埋め込み（`@[youtube]`、`@[tweet]` など） | 非対応 | 通常の Markdown リンクとして解析します。 |

## 単独の URL からの埋め込み

URL だけを書いた行は埋め込みに変換します。

| URL | 状態 | 備考 |
| --- | --- | --- |
| YouTube | 対応 | |
| GitHub のファイル（`https://github.com/o/r/blob/branch/path#L1-L9`） | 対応 | ブラウザーから `raw.githubusercontent.com` に直接アクセスします。 |
| その他の `http(s)` URL | 一部対応 | リンクカードを表示します。OGP 情報にはアプリ側の `ogpEndpoint` が必要で、未指定なら URL のみ表示します。 |

## 診断情報

対応しない終了タグ、閉じていないタグ、生 HTML として残った大文字始まりのタグ、形式不正の tree / quiz / chart フェンスは `file.messages` に警告を記録します。通常は例外を投げません。任意入力で例外を投げないことは [`tests/fuzz.test.ts`](../tests/fuzz.test.ts) で検証しています。

## この表の更新

「非対応」から「対応」への変更は機能追加です。「対応」とした構文の動作変更は破壊的変更です。バージョン方針は [CHANGELOG](../CHANGELOG.md) を参照してください。英語版の表とテストも併せて更新します。

## 数式

| 記法 | 状態 | 補足 |
| --- | --- | --- |
| `$x$` インライン数式 | supported | 標準で有効。通貨のドル記号は `\$` と記述 |
| 独立した `$$` 行で囲む数式 | supported | 行列などの複数行 TeX に対応 |
| `math` コードフェンス | supported | ブロック数式として表示。他言語のコードは変換しない |

React・CLI は KaTeX の HTML＋MathML を同期生成し、SSR に対応する。
既存の stylesheet に CSS とローカルフォントを含む。独自パイプラインでは
`remark-rehype` の後に `inkstreamRehypePlugins` を追加する。
不正な式は表示を残して vfile に診断を追加する。`trust` は false。
テキスト抽出は区切り記号なしの TeX を保持する。Zenn 固有の完全互換は対象外。

### Tabs と CodeGroup

| コンポーネント | 動作に使う属性 | 標準 React レンダラーの動作 |
| --- | --- | --- |
| `Tabs` | `sync="false"` | 最初のパネルを表示。同じ範囲内で同名タブを同期 |
| `Tab` | `title` | タブ名と内容。Tabs の外では見出し付きセクション |
| `CodeGroup` | `sync="false"` | タイトル・ファイル名・言語からコードを選択 |

クリックと左右矢印・Home・End キーで切り替える。非表示パネルも
マウントを維持する。追加・並べ替えでは「タイトル＋同名内の出現順」で
選択とパネルの状態を保持する。選択中のパネルを削除すると先頭へ戻る。
安定した識別には一意なタイトル・コード名を指定する。無名の既定名は
位置に依存し、同名パネル同士の並べ替えでは内容を区別できない。

文書全体と各パネルが独立した同期範囲を作る。同じ範囲の Tabs と
CodeGroup は同期するが、子タブの操作で親や別パネルの選択は変わらない。
別の InkstreamMarkdown インスタンスとも同期しない。パネル以外の内容は
元の順序を保ち、タブ一覧は最初のパネルの直前に置く。

Form は `[hidden]` の祖先を持つ入力（非表示タブ内を含む）を送信から除外し、
非表示の Form 自体も送信しない。再表示すると入力値は残る。表示中の
入力同士で ID が重複すると送信を拒否する。ラベルとアプリ側の状態を
正しく対応させるため、フィールド ID は文書全体で一意にする。
CLI/core は静的なカスタム要素を出力する。
属性名の受理と動作の実装は区別し、上表以外の Mintlify 属性は保証しない。

### コードフェンスの表示指定（React）

任意の peer dependency `shiki` を導入すると、Bash、Blade、C、C++、C#、CSS、
Dockerfile、Go、GraphQL、HTML、INI、Java、JavaScript、JSON、JSX、Makefile、
Markdown、Nginx、PHP、PowerShell、Python、Ruby、Rust、SQL、TOML、TSX、
TypeScript、XML、YAML のコードフェンスに色が付く。`js`、`ts`、`py`、`sh`、
`yml`、`docker`、`cs`、`ps1` など、Shiki の文法が登録する別名も使える。
未対応の言語はプレーンなコードとして表示する。diff は専用の表示処理を使う。

````text
```ts:legacy.ts title="Example.ts" lines highlight="1-3,5"
const example = 1;
```
````

| 指定 | 動作 |
| --- | --- |
| `title="Example.ts"` | 見出しと CodeGroup のタブ名。`言語:ファイル名` より優先 |
| `lines` / `lines="true"` | 1 始まりの行番号。`lines="false"` で無効 |
| `highlight="1-3,5"` | 指定した行と範囲の両端を含めて強調 |

タイトルは二重引用符・単一引用符・空白なしの値に対応する。引用符内の
`\"`・`\\` はエスケープできる。`lines={true}`・`highlight={1-3,5}`
の単純なリテラルも使える。タイトルの式は評価しない。CodeGroup の
ラベルは title、既存の tab、ファイル名、既存の言語・ラベルの順に決める。

0・負数・逆順・数値以外を含む行指定は全体を無視し、範囲外の行番号は
影響しない。空行も数える。表示用の番号はコード本文や Copy ボタンの
結果に含めない。diff はハンク見出しも含めた物理行を数え、元ファイルの
行番号としては扱わない。追加・削除の色を残し、左端の線で指定行を強調する。

SSR 時点で行表示を生成し、Shiki 読み込み後と折り返し時も維持する。
CLI/core はメタ文字列を保持するが表示指定は適用しない。インラインコード・
Mermaid・数式は変更しない。

### コードの折りたたみ（React）

コードフェンスに `expandable` を付けると、最初は先頭12行を表示する。
13行以上のコードには **Show more** / **Show less** ボタンを表示し、
全文表示とプレビューを切り替える。ボタンは `aria-expanded` と
`aria-controls` を持つ。`expandable="true"`・`expandable={true}` も使え、
false で無効になる。タイトル内の単語としては解釈しない。

短いコード・空のコードにはボタンを出さない。物理行を数えるため、
折り返しによる表示行数は閾値に影響しない。diff のハンク見出しも数える。
Copy とテキスト抽出は折りたたみ中も全文を対象とする。タイトル・行番号・
行強調・折り返し・CodeGroup の選択と組み合わせて使える。

SSR も同じプレビューを出力し、ブラウザでの高さ測定は不要。コードブロックが
マウントされたままなら、ストリーミング追記やタブ切り替えでも展開状態を
維持する。CLI/core・インラインコード・Mermaid・数式の動作は変えない。

### 複数行のブロック開始タグ

```markdown
<Card
  title="Documentation"
  href="/docs"
>
ドキュメントを読む。
</Card>
```

既知のブロックタグは属性の間で改行できる。`<Tag` は行頭に置き、
`>` または `/>` で開始タグを終える。最後の属性の後に閉じてもよいが、
同じ行に本文は書かない。属性値自体は各行で完結させる。二重引用符の
文字列・既知の裸属性・既存の真偽値や数値リテラル・同一行の配列は
従来の意味を保つ。

空行・未知のタグ・未完成の値・式・複数行の引用符付き値は結合しない。
インラインタグは従来の記法を使う。リストや引用では既存の字下げ・空行の
規則に従う。コードフェンス・字下げコード・コードスパン・数式内の記法は
保持する。Generative UI のブロックタグは有効化時のみ対象とし、生成途中の
未完成タグから操作可能な UI を作らない。属性はパース前に結合するため、
診断の位置は正規化後のソースを参照する。

### Frame（React）

```markdown
<Frame
  caption="**構成図** — [詳細](/architecture)"
  hint="左から右へ読んでください。"
>
![構成図](/architecture.svg)
</Frame>
```

画像に加え、コード、Mermaid、対応コンポーネントも囲めます。hint は枠の前に、
caption は `figcaption` として下に表示します。キャプションではリンク・太字・強調・
コードを使えます。URL を制限し、HTML・画像・Inkstream コンポーネントは表示しません。
キャプションのリンクは標準 Markdown レンダラーを使い、本文にはアプリの
`components` 設定が適用されます。任意の HTML 動画タグや Mintlify 固有の動画処理は
有効になりません。`extractPlainText` は hint、本文、caption の順に抽出します。

## HTML 埋め込み（React）

`html-embed` コードフェンスに HTML・CSS・SVG を書くと、図として表示します。
通常の `html` フェンスはコード表示です。`all` と `zenn` で利用でき、`basic` では
コードのままです。core/CLI もコードフェンスを保持し、隔離した iframe は生成しません。

````markdown
```html-embed
<style>body { font-family: sans-serif; }</style>
<div><strong>Markdown</strong> → AST → Output</div>
```
````

| 項目 | 動作・制限 |
| --- | --- |
| 隔離 | パース・フィルタリング後に `srcDoc` へ渡し、空の iframe `sandbox` と制限付き CSP を適用 |
| サイズ | UTF-8 のソースで 50 KiB まで。超過時は警告を表示 |
| レイアウト | 幅は親要素に合わせ、高さは 500px 固定。内容に合わせた自動計測は行わない |
| 内容 | 許可リスト内の文書要素、インラインスタイル、SVG、checkbox・radio 入力 |
| 実行・操作 | スクリプト、イベント属性、フォーム、編集用入力、入れ子の iframe、画面遷移を削除または遮断。リンクの文字列は保持 |
| 外部リソース | HTTP(S) と data 形式の画像は読み込み可。外部スクリプト・スタイルシート・フォントは不可 |
| テーマ | ホスト文書の `<html class="dark">` に追従。`<style data-theme="light">` / `<style data-theme="dark">` でテーマ別 CSS を指定 |

画像は外部通信を行う場合があります。ホスト文書から図を隔離する機能であり、任意の
HTML アプリを実行するものではありません。アプリの操作には Generative UI のイベントを使います。
