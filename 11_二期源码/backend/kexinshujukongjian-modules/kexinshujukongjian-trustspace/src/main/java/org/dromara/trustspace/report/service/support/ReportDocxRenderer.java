package org.dromara.trustspace.report.service.support;

import lombok.RequiredArgsConstructor;
import org.apache.poi.util.Units;
import org.apache.poi.xwpf.usermodel.*;
import org.springframework.stereotype.Component;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.math.BigInteger;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 报告 DOCX 渲染器（poi-ooxml XWPFDocument）：封面 → 目录（章节标题列表）→ 每章 标题 + 段落 / 有序列表 + 数据表格（XWPFTable）+ 图表 PNG
 * <p>
 * 章节 content_html 为 ReportSectionBuilder 产出的受控 HTML（h3 / p / table.rpt-table / ol li），按标签粗解析；
 * 图表复用 {@link ReportChartPainter}（与 PDF 同一张图）。字体名写入 run（Microsoft YaHei / 宋体由阅读端回退，不内嵌）。
 * 版本：v2.0.0-m3  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Component
@RequiredArgsConstructor
public class ReportDocxRenderer {

    public static final String CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    private static final String FONT = "Microsoft YaHei";
    private static final String[] CN_NUM = {"一", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二"};
    private static final Pattern BLOCK = Pattern.compile("(?is)<table[^>]*>.*?</table>|<ol[^>]*>.*?</ol>|<ul[^>]*>.*?</ul>|<p[^>]*>.*?</p>|<h3[^>]*>.*?</h3>");
    private static final Pattern ROW = Pattern.compile("(?is)<tr[^>]*>(.*?)</tr>");
    private static final Pattern CELL = Pattern.compile("(?is)<t[dh][^>]*>(.*?)</t[dh]>");
    private static final Pattern LI = Pattern.compile("(?is)<li[^>]*>(.*?)</li>");

    private final ReportPdfRenderer pdfRenderer;

    /** 渲染输出 */
    public record Result(byte[] bytes, int pageCount) {
    }

    public Result render(String title, String scopeName, String period, String meta, List<ReportPdfRenderer.Section> sections, boolean toc) throws Exception {
        try (XWPFDocument doc = new XWPFDocument()) {
            // 封面
            para(doc, "山西（太原）可信数据空间", 11, false, "8C8C8C", ParagraphAlignment.CENTER, 120, 600);
            para(doc, title, 22, true, "1F2D3D", ParagraphAlignment.CENTER, 0, 240);
            para(doc, period, 11, false, "606266", ParagraphAlignment.CENTER, 0, 60);
            para(doc, "范围：" + scopeName, 11, false, "606266", ParagraphAlignment.CENTER, 0, 60);
            para(doc, meta, 11, false, "606266", ParagraphAlignment.CENTER, 0, 0);
            pageBreak(doc);
            // 目录
            if (toc && sections.size() > 1) {
                heading(doc, "目录");
                for (int i = 0; i < sections.size(); i++) {
                    para(doc, cn(i) + "、" + sections.get(i).title(), 11, false, "303133", ParagraphAlignment.LEFT, 0, 60);
                }
                pageBreak(doc);
            }
            // 章节
            for (int i = 0; i < sections.size(); i++) {
                ReportPdfRenderer.Section s = sections.get(i);
                if (i > 0) {
                    pageBreak(doc);
                }
                heading(doc, cn(i) + "、" + s.title());
                byte[] png = ReportChartPainter.paint(s.chartJson(), pdfRenderer.awtFont());
                if (png != null) {
                    XWPFParagraph p = doc.createParagraph();
                    p.setAlignment(ParagraphAlignment.CENTER);
                    p.getCTP().addNewPPr().addNewSpacing().setAfter(BigInteger.valueOf(120));
                    p.createRun().addPicture(new ByteArrayInputStream(png), Document.PICTURE_TYPE_PNG, "chart.png", Units.toEMU(460), Units.toEMU(200));
                }
                body(doc, s.html());
            }
            ByteArrayOutputStream bos = new ByteArrayOutputStream(128 * 1024);
            doc.write(bos);
            // DOCX 无固定页数：封面 + 目录 + 每章至少 1 页（分页符数 + 1）
            int pages = 1 + (toc && sections.size() > 1 ? 1 : 0) + sections.size();
            return new Result(bos.toByteArray(), pages);
        }
    }

    // ------------------------------------------------------------------ HTML 粗解析

    private void body(XWPFDocument doc, String html) {
        if (html == null || html.isBlank()) {
            return;
        }
        Matcher m = BLOCK.matcher(html);
        boolean first = true;
        while (m.find()) {
            String block = m.group();
            String lower = block.toLowerCase();
            if (lower.startsWith("<h3")) {
                if (first) {
                    first = false;
                    continue; // 首个 h3 与章节标题重复
                }
                para(doc, text(block), 12, true, "1F2D3D", ParagraphAlignment.LEFT, 120, 60);
            } else if (lower.startsWith("<table")) {
                table(doc, block);
            } else if (lower.startsWith("<ol") || lower.startsWith("<ul")) {
                Matcher li = LI.matcher(block);
                int n = 1;
                while (li.find()) {
                    para(doc, (lower.startsWith("<ol") ? n++ + ". " : "• ") + text(li.group(1)), 10.5f, false, "303133", ParagraphAlignment.LEFT, 0, 60);
                }
            } else {
                boolean empty = lower.contains("class=\"empty\"");
                para(doc, text(block), 10.5f, false, empty ? "909399" : "303133", ParagraphAlignment.BOTH, 0, 80);
            }
            first = false;
        }
    }

    private void table(XWPFDocument doc, String html) {
        List<List<String>> rows = new ArrayList<>();
        Matcher r = ROW.matcher(html);
        while (r.find()) {
            List<String> cells = new ArrayList<>();
            Matcher c = CELL.matcher(r.group(1));
            while (c.find()) {
                cells.add(text(c.group(1)));
            }
            if (!cells.isEmpty()) {
                rows.add(cells);
            }
        }
        if (rows.isEmpty()) {
            return;
        }
        int cols = rows.stream().mapToInt(List::size).max().orElse(1);
        XWPFTable t = doc.createTable(rows.size(), cols);
        t.setWidth("100%");
        for (int i = 0; i < rows.size(); i++) {
            XWPFTableRow row = t.getRow(i);
            for (int j = 0; j < cols; j++) {
                XWPFTableCell cell = row.getCell(j);
                String v = j < rows.get(i).size() ? rows.get(i).get(j) : "";
                XWPFParagraph p = cell.getParagraphs().isEmpty() ? cell.addParagraph() : cell.getParagraphs().get(0);
                XWPFRun run = p.createRun();
                run.setText(v);
                run.setFontFamily(FONT);
                run.setFontSize(9);
                if (i == 0) {
                    run.setBold(true);
                    cell.setColor("F5F7FA");
                }
            }
        }
        XWPFParagraph gap = doc.createParagraph();
        gap.setSpacingAfter(60);
    }

    // ------------------------------------------------------------------ helpers

    private static void heading(XWPFDocument doc, String text) {
        XWPFParagraph p = doc.createParagraph();
        p.setSpacingAfter(160);
        XWPFRun r = p.createRun();
        r.setText(text);
        r.setBold(true);
        r.setFontSize(15);
        r.setFontFamily(FONT);
        r.setColor("1F2D3D");
    }

    private static void para(XWPFDocument doc, String text, float size, boolean bold, String color, ParagraphAlignment align, int before, int after) {
        XWPFParagraph p = doc.createParagraph();
        p.setAlignment(align);
        p.setSpacingBefore(before);
        p.setSpacingAfter(after);
        XWPFRun r = p.createRun();
        r.setText(text == null ? "" : text);
        r.setBold(bold);
        r.setFontSize((int) size);
        r.setFontFamily(FONT);
        r.setColor(color);
    }

    private static void pageBreak(XWPFDocument doc) {
        doc.createParagraph().createRun().addBreak(BreakType.PAGE);
    }

    private static String text(String html) {
        return html.replaceAll("<[^>]+>", "").replace("&nbsp;", " ").replace("&lt;", "<").replace("&gt;", ">").replace("&amp;", "&").replace("&quot;", "\"").strip();
    }

    private static String cn(int i) {
        return i < CN_NUM.length ? CN_NUM[i] : String.valueOf(i + 1);
    }
}
