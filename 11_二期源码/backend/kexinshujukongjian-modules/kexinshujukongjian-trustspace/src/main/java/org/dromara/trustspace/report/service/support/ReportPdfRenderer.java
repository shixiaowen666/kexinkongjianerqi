package org.dromara.trustspace.report.service.support;

import com.openhtmltopdf.outputdevice.helper.BaseRendererBuilder;
import com.openhtmltopdf.pdfboxout.PdfRendererBuilder;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.dromara.common.core.utils.StringUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.awt.*;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.InputStream;
import java.nio.file.Files;
import java.util.Base64;
import java.util.List;

/**
 * 报告 PDF 渲染器：章节 HTML → openhtmltopdf → PDF（页眉 空间名/周期、页脚 页码、目录带页码、图表 PNG 内嵌）
 * <p>
 * CJK 字体解析顺序：① 配置 trustspace.report.font-path（系统 Noto Sans CJK 等，支持 .ttf/.otf；.ttc 取首个字体）
 * ② report 包内嵌 OFL 子集字体 fonts/NotoSansSC-Regular-GB2312.ttf（见同目录 README.md）。
 * 两者均不可用时 {@link #available()} 为 false，调用方回退 {@link SimplePdfWriter}。
 * 版本：v2.0.0-m2  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
@Slf4j
@Component
public class ReportPdfRenderer {

    public static final String FONT_FAMILY = "Noto Sans SC";
    private static final String EMBEDDED = "org/dromara/trustspace/report/fonts/NotoSansSC-Regular-GB2312.ttf";
    private static final String[] CN_NUM = {"一", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二"};

    @Value("${trustspace.report.font-path:}")
    private String fontPath;

    /** 字体字节（内存常驻，约 2.3 MB；每次渲染以新流供给 openhtmltopdf） */
    private byte[] fontBytes;
    private String fontSource;
    private Font awtFont;

    /** 渲染输入 */
    public record Section(String code, String title, String html, String chartJson) {
    }

    /** 渲染输出 */
    public record Result(byte[] bytes, int pageCount) {
    }

    @PostConstruct
    public void init() {
        try {
            if (StringUtils.isNotBlank(fontPath)) {
                File f = new File(fontPath.trim());
                if (f.isFile() && f.canRead()) {
                    fontBytes = Files.readAllBytes(f.toPath());
                    fontSource = "font-path:" + f.getAbsolutePath();
                } else {
                    log.warn("[W7] trustspace.report.font-path={} 不可读，回退内嵌字体", fontPath);
                }
            }
            if (fontBytes == null) {
                ClassPathResource res = new ClassPathResource(EMBEDDED);
                if (res.exists()) {
                    try (InputStream in = res.getInputStream()) {
                        fontBytes = in.readAllBytes();
                    }
                    fontSource = "embedded:NotoSansSC-Regular-GB2312.ttf(OFL-1.1)";
                }
            }
            if (fontBytes != null) {
                try {
                    awtFont = Font.createFont(Font.TRUETYPE_FONT, new ByteArrayInputStream(fontBytes));
                } catch (Exception e) {
                    log.warn("[W7] 图表字体加载失败，图表将使用 JVM 默认字体：{}", e.getMessage());
                }
            }
            log.info("[W7] 报告 PDF 渲染器就绪：font={} available={}", fontSource, available());
        } catch (Exception e) {
            log.error("[W7] 报告 PDF 渲染器初始化失败，将回退 SimplePdfWriter", e);
            fontBytes = null;
        }
    }

    public boolean available() {
        return fontBytes != null;
    }

    public String fontSource() {
        return fontSource;
    }

    /** 供 DOCX 渲染器复用的图表字体（可能为 null） */
    public java.awt.Font awtFont() {
        return awtFont;
    }

    /**
     * 渲染 PDF
     *
     * @param title     报告标题
     * @param scopeName 页眉左：空间范围名
     * @param period    页眉右：统计周期文案
     * @param meta      封面副标题（生成人 / 时间等）
     * @param sections  章节
     * @param toc       是否输出目录
     */
    public Result render(String title, String scopeName, String period, String meta, List<Section> sections, boolean toc) throws Exception {
        if (!available()) {
            throw new IllegalStateException("CJK 字体不可用");
        }
        String html = buildHtml(title, scopeName, period, meta, sections, toc);
        PdfRendererBuilder b = new PdfRendererBuilder();
        b.useFastMode();
        b.useFont(() -> new ByteArrayInputStream(fontBytes), FONT_FAMILY, 400, BaseRendererBuilder.FontStyle.NORMAL, true);
        b.withProducer("TrustSpace Report (openhtmltopdf)");
        b.withHtmlContent(html, null);
        ByteArrayOutputStream bos = new ByteArrayOutputStream(256 * 1024);
        b.toStream(bos);
        b.run();
        byte[] bytes = bos.toByteArray();
        int pages;
        try (PDDocument doc = PDDocument.load(bytes)) {
            pages = doc.getNumberOfPages();
        }
        return new Result(bytes, pages);
    }

    // ------------------------------------------------------------------ HTML 组装

    String buildHtml(String title, String scopeName, String period, String meta, List<Section> sections, boolean toc) {
        StringBuilder sb = new StringBuilder(32 * 1024);
        sb.append("<!DOCTYPE html><html><head><meta charset=\"utf-8\"/><title>").append(esc(title)).append("</title><style>")
            .append(css()).append("</style></head><body>");
        // 页眉（running element）
        sb.append("<div id=\"hdr\"><span class=\"l\">").append(esc(scopeName)).append("</span><span class=\"r\">").append(esc(period)).append("</span></div>");
        // 封面
        sb.append("<div class=\"cover\"><div class=\"brand\">山西（太原）可信数据空间</div><h1>").append(esc(title)).append("</h1>")
            .append("<p class=\"sub\">").append(esc(period)).append("</p><p class=\"sub\">").append(esc(meta)).append("</p></div>");
        // 目录
        if (toc && sections.size() > 1) {
            sb.append("<div class=\"toc\"><h2>目录</h2><ol>");
            for (int i = 0; i < sections.size(); i++) {
                sb.append("<li><a href=\"#sec-").append(i + 1).append("\">").append(cn(i)).append("、").append(esc(sections.get(i).title())).append("</a></li>");
            }
            sb.append("</ol></div>");
        }
        // 章节
        for (int i = 0; i < sections.size(); i++) {
            Section s = sections.get(i);
            sb.append("<div class=\"sec\" id=\"sec-").append(i + 1).append("\"><h2>").append(cn(i)).append("、").append(esc(s.title())).append("</h2>");
            String body = s.html() == null ? "" : stripLeadingH3(s.html());
            byte[] png = ReportChartPainter.paint(s.chartJson(), awtFont);
            if (png != null) {
                sb.append("<div class=\"chart\"><img src=\"data:image/png;base64,").append(Base64.getEncoder().encodeToString(png)).append("\"/></div>");
            }
            sb.append(body).append("</div>");
        }
        sb.append("</body></html>");
        return sb.toString();
    }

    private static String css() {
        return "@page{size:A4;margin:24mm 18mm 20mm 18mm;"
            + "@top-center{content:element(hdr)}"
            + "@bottom-center{content:'第 ' counter(page) ' 页 / 共 ' counter(pages) ' 页';font-family:'" + FONT_FAMILY + "';font-size:9pt;color:#8c8c8c}}"
            + "body{font-family:'" + FONT_FAMILY + "';font-size:10.5pt;line-height:1.7;color:#303133}"
            + "#hdr{position:running(hdr);width:100%;font-size:9pt;color:#8c8c8c;border-bottom:1px solid #dcdfe6;padding-bottom:2pt}"
            + "#hdr .r{float:right}"
            + ".cover{text-align:center;padding-top:150pt;page-break-after:always}"
            + ".cover .brand{font-size:12pt;color:#8c8c8c;letter-spacing:2pt;margin-bottom:28pt}"
            + ".cover h1{font-size:24pt;font-weight:normal;margin:0 0 20pt 0;color:#1f2d3d}"
            + ".cover .sub{font-size:11pt;color:#606266;margin:4pt 0}"
            + ".toc{page-break-after:always}"
            + ".toc h2,.sec h2{font-size:15pt;border-left:4pt solid #409eff;padding-left:8pt;margin:0 0 12pt 0;font-weight:normal;color:#1f2d3d}"
            + ".toc ol{list-style:none;padding:0;margin:0}"
            + ".toc li{padding:5pt 0;border-bottom:1px dashed #ebeef5}"
            + ".toc a{text-decoration:none;color:#303133}"
            + ".toc li a::after{content:leader('.') target-counter(attr(href),page);color:#8c8c8c}"
            + ".sec{page-break-before:always}"
            + ".sec h3{display:none}"
            + ".sec p{margin:6pt 0;text-align:justify}"
            + ".sec b{color:#1f2d3d}"
            + ".chart{margin:8pt 0 10pt 0;text-align:center}"
            + ".chart img{width:100%;height:auto}"
            + "table.rpt-table{width:100%;border-collapse:collapse;margin:8pt 0;font-size:9.5pt;-fs-table-paginate:paginate}"
            + "table.rpt-table th{background:#f5f7fa;color:#606266;font-weight:normal;text-align:left;padding:5pt 6pt;border:1px solid #e4e7ed}"
            + "table.rpt-table td{padding:4pt 6pt;border:1px solid #e4e7ed}"
            + "table.rpt-table tr{page-break-inside:avoid}"
            + "p.empty{color:#909399;font-style:italic}"
            + "ol,ul{padding-left:18pt}li{margin:3pt 0}";
    }

    /** 章节 HTML 自带的 <h3>标题</h3> 与 PDF 的 <h2> 重复，去掉首个 h3 */
    private static String stripLeadingH3(String html) {
        String t = html.trim();
        if (t.startsWith("<h3>")) {
            int end = t.indexOf("</h3>");
            if (end > 0) {
                return t.substring(end + 5);
            }
        }
        return t;
    }

    private static String cn(int i) {
        return i < CN_NUM.length ? CN_NUM[i] : String.valueOf(i + 1);
    }

    private static String esc(String s) {
        return s == null ? "" : s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;");
    }
}
