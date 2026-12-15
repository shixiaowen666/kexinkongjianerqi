# 报告 PDF 内嵌 CJK 字体

| 项目 | 说明 |
|---|---|
| 文件 | `NotoSansSC-Regular-GB2312.ttf`（约 2.3 MB，8004 字形） |
| 来源 | Google Fonts 仓库 `ofl/notosanssc/NotoSansSC[wght].ttf`（Noto Sans SC 可变字体，Adobe / Google 出品） |
| 许可 | SIL Open Font License 1.1（见同目录 `OFL.txt`）；允许随软件内嵌与再分发，不得单独出售 |
| 加工 | fontTools 4.68：`instancer` 固定 wght=400 → `subset` 保留 ASCII、Latin-1、GB2312 全部 6763 汉字 + 682 符号、CJK 标点（U+3000–303F）、全角（U+FF00–FFEF）、常用符号（①②③ ※ → ％ ￥ 等）；去 hinting |
| 用途 | `trustspace.report.font-path` 为空时，`ReportPdfRenderer` 以 classpath 方式加载本字体注册到 openhtmltopdf（family `Noto Sans SC`），同时供 Java2D 图表绘制 |
| 覆盖范围外 | GBK 扩展区生僻字（如「㐀」）会显示为空白；生产环境建议配置 `trustspace.report.font-path` 指向系统 Noto Sans CJK（`apt install fonts-noto-cjk`） |

重新生成（需 fontTools）：

```python
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset
f = instancer.instantiateVariableFont(TTFont('NotoSansSC[wght].ttf'), {'wght': 400})
f.save('regular.ttf')
chars = {chr(c) for c in range(0x20, 0x7F)} | {chr(c) for c in range(0xA0, 0x100)}
for b1 in range(0xA1, 0xF8):
    for b2 in range(0xA1, 0xFF):
        try: chars.add(bytes([b1, b2]).decode('gb2312'))
        except Exception: pass
for a, b in [(0x2000,0x206F),(0x2100,0x214F),(0x2190,0x21FF),(0x2460,0x24FF),(0x25A0,0x25FF),(0x3000,0x303F),(0xFF00,0xFFEF),(0x2600,0x2606),(0x2E80,0x2E99)]:
    chars |= {chr(c) for c in range(a, b + 1)}
opts = subset.Options(); opts.layout_features = ['kern', 'liga']; opts.name_IDs = ['*']; opts.hinting = False; opts.desubroutinize = True
s = subset.Subsetter(opts); s.populate(text=''.join(sorted(chars)))
font = TTFont('regular.ttf'); s.subset(font); font.save('NotoSansSC-Regular-GB2312.ttf')
```
