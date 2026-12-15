package org.dromara.trustspace.report.service.support;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/**
 * 零依赖简易 PDF 生成器（占位实现：待架构师批准 openhtmltopdf / iText 依赖后替换为 HTML 渲染）
 * <p>
 * 用 PDF 内置 CJK 字体 STSong-Light + UniGB-UCS2-H 编码（不嵌入字体，Chrome / pdf.js / Acrobat 均可渲染中文），
 * A4 纵向，自动换行与分页；正文由章节 HTML 去标签后的纯文本构成。
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
public final class SimplePdfWriter {

    private SimplePdfWriter() {
    }

    private static final int PAGE_W = 595;
    private static final int PAGE_H = 842;
    private static final int MARGIN = 50;
    private static final int BODY_SIZE = 11;
    private static final int H1_SIZE = 20;
    private static final int H2_SIZE = 14;
    private static final int LEADING = 18;

    /** 一个待排版的文本行（含字号） */
    private record Line(String text, int size, int gapBefore) {
    }

    /** 章节：标题 + 纯文本段落 */
    public record Section(String title, String text) {
    }

    /** 生成 PDF 字节；返回 [bytes, pageCount] */
    public static Result render(String title, String subTitle, List<Section> sections) {
        List<Line> lines = new ArrayList<>();
        lines.add(new Line(title, H1_SIZE, 0));
        if (subTitle != null && !subTitle.isBlank()) {
            lines.add(new Line(subTitle, BODY_SIZE, 4));
        }
        for (Section s : sections) {
            lines.add(new Line(s.title(), H2_SIZE, 14));
            for (String para : s.text().split("\n")) {
                String p = para.strip();
                if (p.isEmpty()) {
                    continue;
                }
                for (String w : wrap(p, BODY_SIZE)) {
                    lines.add(new Line(w, BODY_SIZE, 0));
                }
                lines.add(new Line("", BODY_SIZE, 0));
            }
        }
        // 分页
        List<List<Line>> pages = new ArrayList<>();
        List<Line> cur = new ArrayList<>();
        int y = PAGE_H - MARGIN;
        for (Line l : lines) {
            int need = l.gapBefore() + Math.max(LEADING, l.size() + 6);
            if (y - need < MARGIN) {
                pages.add(cur);
                cur = new ArrayList<>();
                y = PAGE_H - MARGIN;
            }
            cur.add(l);
            y -= need;
        }
        pages.add(cur);

        // 对象：1 Catalog, 2 Pages, 3 Font, 4 CIDFont, 5 Descriptor, 之后每页 2 个对象（Page + Content）
        List<byte[]> objects = new ArrayList<>();
        int firstPageObj = 6;
        StringBuilder kids = new StringBuilder();
        for (int i = 0; i < pages.size(); i++) {
            kids.append(firstPageObj + i * 2).append(" 0 R ");
        }
        objects.add(ascii("<< /Type /Catalog /Pages 2 0 R >>"));
        objects.add(ascii("<< /Type /Pages /Kids [" + kids.toString().trim() + "] /Count " + pages.size() + " >>"));
        objects.add(ascii("<< /Type /Font /Subtype /Type0 /BaseFont /STSong-Light /Encoding /UniGB-UCS2-H /DescendantFonts [4 0 R] >>"));
        objects.add(ascii("<< /Type /Font /Subtype /CIDFontType0 /BaseFont /STSong-Light /CIDSystemInfo << /Registry (Adobe) /Ordering (GB1) /Supplement 2 >> /FontDescriptor 5 0 R /DW 1000 /W [1 95 500] >>"));
        objects.add(ascii("<< /Type /FontDescriptor /FontName /STSong-Light /Flags 4 /FontBBox [-25 -254 1000 880] /ItalicAngle 0 /Ascent 880 /Descent -120 /CapHeight 737 /StemV 80 >>"));
        for (int i = 0; i < pages.size(); i++) {
            int pageObj = firstPageObj + i * 2;
            int contentObj = pageObj + 1;
            objects.add(ascii("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + PAGE_W + " " + PAGE_H + "] /Resources << /Font << /F1 3 0 R >> >> /Contents " + contentObj + " 0 R >>"));
            StringBuilder cs = new StringBuilder("BT\n");
            int yy = PAGE_H - MARGIN;
            for (Line l : pages.get(i)) {
                yy -= l.gapBefore() + Math.max(LEADING, l.size() + 6);
                if (!l.text().isEmpty()) {
                    cs.append("/F1 ").append(l.size()).append(" Tf 1 0 0 1 ").append(MARGIN).append(' ').append(yy).append(" Tm <").append(hexUcs2(l.text())).append("> Tj\n");
                }
            }
            String footer = "第 " + (i + 1) + " / " + pages.size() + " 页";
            cs.append("/F1 9 Tf 1 0 0 1 ").append(PAGE_W / 2 - 30).append(' ').append(MARGIN / 2).append(" Tm <").append(hexUcs2(footer)).append("> Tj\n");
            cs.append("ET");
            byte[] stream = cs.toString().getBytes(StandardCharsets.US_ASCII);
            ByteArrayOutputStream co = new ByteArrayOutputStream();
            write(co, "<< /Length " + stream.length + " >>\nstream\n");
            co.writeBytes(stream);
            write(co, "\nendstream");
            objects.add(co.toByteArray());
        }

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        write(out, "%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n");
        List<Integer> offsets = new ArrayList<>();
        for (int i = 0; i < objects.size(); i++) {
            offsets.add(out.size());
            write(out, (i + 1) + " 0 obj\n");
            out.writeBytes(objects.get(i));
            write(out, "\nendobj\n");
        }
        int xref = out.size();
        write(out, "xref\n0 " + (objects.size() + 1) + "\n0000000000 65535 f \n");
        for (int off : offsets) {
            write(out, String.format("%010d 00000 n \n", off));
        }
        write(out, "trailer\n<< /Size " + (objects.size() + 1) + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF\n");
        return new Result(out.toByteArray(), pages.size());
    }

    public record Result(byte[] bytes, int pageCount) {
    }

    /** HTML → 纯文本（表格行用「 | 」分隔） */
    public static String htmlToText(String html) {
        if (html == null) {
            return "";
        }
        String s = html.replaceAll("(?i)<\\s*(br|/p|/li|/tr|/h[1-6]|/ol|/ul)\\s*/?>", "\n")
            .replaceAll("(?i)</t[dh]>", " | ")
            .replaceAll("(?i)<li>", "• ")
            .replaceAll("<[^>]+>", "")
            .replace("&nbsp;", " ").replace("&lt;", "<").replace("&gt;", ">").replace("&amp;", "&").replace("&quot;", "\"");
        StringBuilder sb = new StringBuilder();
        for (String line : s.split("\n")) {
            String t = line.strip();
            if (t.endsWith("|")) {
                t = t.substring(0, t.length() - 1).strip();
            }
            if (!t.isEmpty()) {
                sb.append(t).append('\n');
            }
        }
        return sb.toString();
    }

    private static List<String> wrap(String text, int size) {
        double maxW = PAGE_W - 2.0 * MARGIN;
        List<String> out = new ArrayList<>();
        StringBuilder cur = new StringBuilder();
        double w = 0;
        for (int i = 0; i < text.length(); i++) {
            char ch = text.charAt(i);
            double cw = ch < 128 ? size * 0.5 : size;
            if (w + cw > maxW && cur.length() > 0) {
                out.add(cur.toString());
                cur.setLength(0);
                w = 0;
            }
            cur.append(ch);
            w += cw;
        }
        if (cur.length() > 0) {
            out.add(cur.toString());
        }
        return out;
    }

    private static String hexUcs2(String s) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            if (Character.isSurrogate(ch)) {
                ch = '?';
            }
            sb.append(String.format("%04X", (int) ch));
        }
        return sb.toString();
    }

    private static byte[] ascii(String s) {
        return s.getBytes(StandardCharsets.US_ASCII);
    }

    private static void write(ByteArrayOutputStream out, String s) {
        out.writeBytes(s.getBytes(StandardCharsets.ISO_8859_1));
    }
}
