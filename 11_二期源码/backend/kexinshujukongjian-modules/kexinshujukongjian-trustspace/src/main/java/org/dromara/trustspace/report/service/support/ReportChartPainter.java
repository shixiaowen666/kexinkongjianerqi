package org.dromara.trustspace.report.service.support;

import com.fasterxml.jackson.databind.JsonNode;
import org.dromara.common.json.utils.JsonUtils;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.geom.Arc2D;
import java.awt.geom.Ellipse2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/**
 * 报告图表绘制器（方案 A：服务端 Java2D 直接绘制 PNG，零额外依赖）
 * <p>
 * 输入为章节 chart_json（与前端 ECharts 预览共用同一份数据）：
 * {type:'line'|'bar', x:[...], series:[{name,data:[...]}]} 或 {type:'pie', data:[{name,value}]}
 * 输出 PNG 字节；任何异常返回 null，由调用方降级为仅数据表格。
 * 版本：v2.0.0-m2  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
public final class ReportChartPainter {

    private static final int W = 1200;
    private static final int H = 520;
    private static final Color[] PALETTE = {
        new Color(0x40, 0x9E, 0xFF), new Color(0x67, 0xC2, 0x3A), new Color(0xE6, 0xA2, 0x3C), new Color(0xF5, 0x6C, 0x6C),
        new Color(0x72, 0x2E, 0xD1), new Color(0x13, 0xC2, 0xC2), new Color(0xFA, 0x8C, 0x16), new Color(0x2F, 0x54, 0xEB),
        new Color(0xEB, 0x2F, 0x96), new Color(0x90, 0x93, 0x99)
    };
    private static final Color AXIS = new Color(0xDC, 0xDF, 0xE6);
    private static final Color TEXT = new Color(0x60, 0x62, 0x66);

    private ReportChartPainter() {
    }

    /** 绘制；chartJson 为空或解析失败返回 null */
    public static byte[] paint(String chartJson, Font font) {
        if (chartJson == null || chartJson.isBlank()) {
            return null;
        }
        try {
            JsonNode root = JsonUtils.parseObject(chartJson, JsonNode.class);
            if (root == null) {
                return null;
            }
            String type = root.path("type").asText("bar");
            BufferedImage img = new BufferedImage(W, H, BufferedImage.TYPE_INT_ARGB);
            Graphics2D g = img.createGraphics();
            try {
                g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
                g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
                g.setRenderingHint(RenderingHints.KEY_STROKE_CONTROL, RenderingHints.VALUE_STROKE_PURE);
                g.setColor(Color.WHITE);
                g.fillRect(0, 0, W, H);
                Font base = (font == null ? new Font(Font.SANS_SERIF, Font.PLAIN, 22) : font.deriveFont(Font.PLAIN, 22f));
                g.setFont(base);
                boolean drawn = switch (type) {
                    case "pie" -> pie(g, root, base);
                    case "line" -> xy(g, root, base, true);
                    default -> xy(g, root, base, false);
                };
                if (!drawn) {
                    return null;
                }
            } finally {
                g.dispose();
            }
            ByteArrayOutputStream bos = new ByteArrayOutputStream();
            ImageIO.write(img, "png", bos);
            return bos.toByteArray();
        } catch (Throwable e) {
            return null;
        }
    }

    // ------------------------------------------------------------------ 柱 / 折线

    private static boolean xy(Graphics2D g, JsonNode root, Font base, boolean line) {
        List<String> x = new ArrayList<>();
        root.path("x").forEach(n -> x.add(n.asText()));
        List<String> names = new ArrayList<>();
        List<List<Double>> series = new ArrayList<>();
        for (JsonNode s : root.path("series")) {
            names.add(s.path("name").asText(""));
            List<Double> d = new ArrayList<>();
            s.path("data").forEach(v -> d.add(v.isNumber() ? v.asDouble() : parse(v.asText())));
            series.add(d);
        }
        if (x.isEmpty() || series.isEmpty()) {
            return false;
        }
        int left = 110, right = series.size() > 1 ? 110 : 40, top = 50, bottom = 90;
        int pw = W - left - right, ph = H - top - bottom;
        // 轴
        g.setColor(AXIS);
        g.setStroke(new BasicStroke(2f));
        g.drawLine(left, top + ph, left + pw, top + ph);
        g.drawLine(left, top, left, top + ph);
        // 每条序列独立量纲：第 1 条用左轴，第 2 条用右轴，其余与第 1 条同轴
        double max0 = max(series.get(0));
        double max1 = series.size() > 1 ? max(series.get(1)) : max0;
        g.setFont(base.deriveFont(18f));
        for (int i = 0; i <= 4; i++) {
            int y = top + ph - ph * i / 4;
            g.setColor(new Color(0xF0, 0xF2, 0xF5));
            if (i > 0) {
                g.drawLine(left, y, left + pw, y);
            }
            g.setColor(TEXT);
            String l = fmt(max0 * i / 4);
            g.drawString(l, left - 12 - g.getFontMetrics().stringWidth(l), y + 6);
            if (series.size() > 1) {
                g.drawString(fmt(max1 * i / 4), left + pw + 12, y + 6);
            }
        }
        int n = x.size();
        double slot = (double) pw / n;
        // x 轴标签（过多时抽样）
        int step = Math.max(1, (int) Math.ceil(n / 12.0));
        g.setColor(TEXT);
        for (int i = 0; i < n; i += step) {
            String l = x.get(i);
            int cx = (int) (left + slot * i + slot / 2);
            g.drawString(l, cx - g.getFontMetrics().stringWidth(l) / 2, top + ph + 30);
        }
        // 序列
        for (int si = 0; si < series.size(); si++) {
            List<Double> d = series.get(si);
            double mx = si == 1 ? max1 : max0;
            Color c = PALETTE[si % PALETTE.length];
            boolean asLine = line ? si == 0 || series.size() == 1 ? true : false : false;
            if (line && si > 0) {
                asLine = false; // 折线图的第 2 条序列以柱呈现（如 订单数）
            }
            if (asLine) {
                g.setColor(c);
                g.setStroke(new BasicStroke(3f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
                int px = -1, py = -1;
                for (int i = 0; i < n && i < d.size(); i++) {
                    int cx = (int) (left + slot * i + slot / 2);
                    int cy = (int) (top + ph - ph * (mx == 0 ? 0 : d.get(i) / mx));
                    if (px >= 0) {
                        g.drawLine(px, py, cx, cy);
                    }
                    g.fill(new Ellipse2D.Double(cx - 4, cy - 4, 8, 8));
                    px = cx;
                    py = cy;
                }
            } else {
                int bars = line ? 1 : series.size();
                int bi = line ? 0 : si;
                double bw = Math.max(4, Math.min(60, slot * 0.6 / bars));
                g.setColor(line ? new Color(c.getRed(), c.getGreen(), c.getBlue(), 110) : c);
                for (int i = 0; i < n && i < d.size(); i++) {
                    double v = d.get(i);
                    int bh = (int) (ph * (mx == 0 ? 0 : v / mx));
                    double bx = left + slot * i + slot / 2 - bw * bars / 2 + bw * bi;
                    g.fillRoundRect((int) bx, top + ph - bh, (int) bw, bh, 4, 4);
                }
            }
        }
        legend(g, names, base, left, 18);
        return true;
    }

    // ------------------------------------------------------------------ 饼

    private static boolean pie(Graphics2D g, JsonNode root, Font base) {
        List<String> names = new ArrayList<>();
        List<Double> vals = new ArrayList<>();
        for (JsonNode d : root.path("data")) {
            double v = d.path("value").isNumber() ? d.path("value").asDouble() : parse(d.path("value").asText());
            if (v > 0) {
                names.add(d.path("name").asText(""));
                vals.add(v);
            }
        }
        double total = vals.stream().mapToDouble(Double::doubleValue).sum();
        if (names.isEmpty() || total <= 0) {
            return false;
        }
        int r = 190, cx = 300, cy = H / 2;
        double start = 90;
        for (int i = 0; i < vals.size(); i++) {
            double ext = -360.0 * vals.get(i) / total;
            g.setColor(PALETTE[i % PALETTE.length]);
            g.fill(new Arc2D.Double(cx - r, cy - r, 2.0 * r, 2.0 * r, start, ext, Arc2D.PIE));
            start += ext;
        }
        g.setColor(Color.WHITE);
        g.fill(new Ellipse2D.Double(cx - r * 0.55, cy - r * 0.55, r * 1.1, r * 1.1));
        // 右侧图例含占比
        g.setFont(base.deriveFont(20f));
        int lx = 560, ly = 70;
        for (int i = 0; i < names.size() && i < 14; i++) {
            g.setColor(PALETTE[i % PALETTE.length]);
            g.fillRoundRect(lx, ly - 14, 18, 18, 4, 4);
            g.setColor(TEXT);
            String pct = new BigDecimal(vals.get(i) * 100 / total).setScale(1, java.math.RoundingMode.HALF_UP) + "%";
            g.drawString(names.get(i) + "　" + fmt(vals.get(i)) + "（" + pct + "）", lx + 28, ly + 2);
            ly += 30;
        }
        return true;
    }

    // ------------------------------------------------------------------ helpers

    private static void legend(Graphics2D g, List<String> names, Font base, int x, int y) {
        g.setFont(base.deriveFont(18f));
        int cx = x;
        for (int i = 0; i < names.size(); i++) {
            g.setColor(PALETTE[i % PALETTE.length]);
            g.fillRoundRect(cx, y - 2, 22, 12, 3, 3);
            g.setColor(TEXT);
            g.drawString(names.get(i), cx + 28, y + 9);
            cx += 28 + g.getFontMetrics().stringWidth(names.get(i)) + 36;
        }
    }

    private static double max(List<Double> d) {
        double m = 0;
        for (Double v : d) {
            if (v != null && v > m) {
                m = v;
            }
        }
        return m == 0 ? 1 : nice(m);
    }

    /** 轴上限取整到 1/2/5 × 10^n */
    private static double nice(double v) {
        double exp = Math.pow(10, Math.floor(Math.log10(v)));
        double f = v / exp;
        double nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
        return nf * exp;
    }

    private static double parse(String s) {
        try {
            return Double.parseDouble(s.replace(",", ""));
        } catch (Exception e) {
            return 0;
        }
    }

    private static String fmt(double v) {
        if (v >= 1_0000_0000) {
            return new BigDecimal(v / 1_0000_0000).setScale(1, java.math.RoundingMode.HALF_UP) + "亿";
        }
        if (v >= 1_0000) {
            return new BigDecimal(v / 1_0000).setScale(1, java.math.RoundingMode.HALF_UP) + "万";
        }
        return v == Math.floor(v) ? String.valueOf((long) v) : new BigDecimal(v).setScale(1, java.math.RoundingMode.HALF_UP).toPlainString();
    }
}
