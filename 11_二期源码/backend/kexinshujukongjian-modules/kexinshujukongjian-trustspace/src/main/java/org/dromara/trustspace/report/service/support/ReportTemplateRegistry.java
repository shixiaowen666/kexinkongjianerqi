package org.dromara.trustspace.report.service.support;

import org.dromara.common.core.exception.ServiceException;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.trustspace.report.domain.vo.TsReportTemplateVo;
import org.dromara.trustspace.report.domain.vo.TsReportTemplateVo.SectionMeta;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.time.temporal.IsoFields;
import java.time.temporal.TemporalAdjusters;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 报告模板注册表（代码内置，与字典 ts_report_template 取值一致）+ 周期值解析
 * <p>
 * 周期值格式：DAILY yyyy-MM-dd / WEEKLY yyyy-Www（ISO 周）/ MONTHLY yyyy-MM / QUARTERLY yyyy-Qn / TOPIC yyyyMMdd-yyyyMMdd（≤365 天）
 * 版本：v2.0.0-m1  创建：AI研发(W7)  日期：2026-12-12
 *
 * @author 蚂蚁
 */
public final class ReportTemplateRegistry {

    private ReportTemplateRegistry() {
    }

    public static final String DAILY = "DAILY";
    public static final String WEEKLY = "WEEKLY";
    public static final String MONTHLY = "MONTHLY";
    public static final String QUARTERLY = "QUARTERLY";
    public static final String TOPIC = "TOPIC";

    public static final String SCOPE_ALL = "ALL";
    public static final String SCOPE_SPACE = "SPACE";

    /** 全部章节（顺序即报告正文顺序） */
    public static final List<SectionMeta> ALL_SECTIONS = List.of(
        new SectionMeta("summary", "经营概览", "订单数 / 交易额 / 新增需求 / 活跃伙伴 及环比"),
        new SectionMeta("trade", "交易分析", "交易额与订单数走势（一期订单）"),
        new SectionMeta("demand", "需求分析", "新增需求、类型分布、热门领域"),
        new SectionMeta("partner", "生态伙伴", "伙伴规模、新增入驻、活跃伙伴 Top"),
        new SectionMeta("product", "产品热度", "在架产品 Top10 交易额"),
        new SectionMeta("region", "区域分布", "订单按地市分布"),
        new SectionMeta("suggest", "运营建议", "基于规则模板自动生成的结论与建议")
    );
    private static final Map<String, SectionMeta> SECTION_MAP = new LinkedHashMap<>();

    static {
        ALL_SECTIONS.forEach(s -> SECTION_MAP.put(s.getCode(), s));
    }

    private static final Pattern P_DAY = Pattern.compile("^(\\d{4})-(\\d{2})-(\\d{2})$");
    private static final Pattern P_WEEK = Pattern.compile("^(\\d{4})-W(\\d{2})$");
    private static final Pattern P_MONTH = Pattern.compile("^(\\d{4})-(\\d{2})$");
    private static final Pattern P_QUARTER = Pattern.compile("^(\\d{4})-Q([1-4])$");
    private static final Pattern P_TOPIC = Pattern.compile("^(\\d{8})-(\\d{8})$");
    private static final DateTimeFormatter F8 = DateTimeFormatter.ofPattern("yyyyMMdd");

    public static List<TsReportTemplateVo> templates() {
        LocalDate today = LocalDate.now();
        List<String> defaults = List.of("summary", "trade", "demand", "partner", "region", "suggest");
        LocalDate lastWeek = today.minusWeeks(1);
        YearMonth lastMonth = YearMonth.from(today).minusMonths(1);
        int q = (today.getMonthValue() - 1) / 3 + 1;
        String lastQuarter = q == 1 ? (today.getYear() - 1) + "-Q4" : today.getYear() + "-Q" + (q - 1);
        return List.of(
            new TsReportTemplateVo(DAILY, "经营日报", "yyyy-MM-dd", today.minusDays(1).toString(), ALL_SECTIONS, defaults),
            new TsReportTemplateVo(WEEKLY, "经营周报", "yyyy-Www（ISO 周）",
                lastWeek.get(IsoFields.WEEK_BASED_YEAR) + "-W" + String.format("%02d", lastWeek.get(IsoFields.WEEK_OF_WEEK_BASED_YEAR)), ALL_SECTIONS, defaults),
            new TsReportTemplateVo(MONTHLY, "经营月报", "yyyy-MM", lastMonth.toString(), ALL_SECTIONS, defaults),
            new TsReportTemplateVo(QUARTERLY, "经营季报", "yyyy-Qn", lastQuarter, ALL_SECTIONS, defaults),
            new TsReportTemplateVo(TOPIC, "专题报告", "yyyyMMdd-yyyyMMdd（≤365 天）",
                today.minusDays(30).format(F8) + "-" + today.format(F8), ALL_SECTIONS, List.of("summary", "demand", "product", "suggest"))
        );
    }

    public static String templateName(String code) {
        return templates().stream().filter(t -> t.getTemplateCode().equals(code)).map(TsReportTemplateVo::getTemplateName)
            .findFirst().orElse(code);
    }

    public static boolean isTemplate(String code) {
        return DAILY.equals(code) || WEEKLY.equals(code) || MONTHLY.equals(code) || QUARTERLY.equals(code) || TOPIC.equals(code);
    }

    public static SectionMeta section(String code) {
        return SECTION_MAP.get(code);
    }

    /** 校验并按正文顺序规范化章节编码（去重、去未知） */
    public static List<String> normalizeSections(List<String> codes) {
        if (codes == null || codes.isEmpty()) {
            throw new ServiceException("请至少勾选一个章节");
        }
        Set<String> wanted = new HashSet<>();
        for (String c : codes) {
            if (StringUtils.isBlank(c)) {
                continue;
            }
            String k = c.trim();
            if (!SECTION_MAP.containsKey(k)) {
                throw new ServiceException("未知章节：" + k);
            }
            wanted.add(k);
        }
        if (wanted.isEmpty()) {
            throw new ServiceException("请至少勾选一个章节");
        }
        List<String> out = new ArrayList<>();
        ALL_SECTIONS.forEach(s -> {
            if (wanted.contains(s.getCode())) {
                out.add(s.getCode());
            }
        });
        return out;
    }

    /** 解析周期值 → [start, end]（闭区间） */
    public static LocalDate[] parsePeriod(String templateCode, String periodValue) {
        if (StringUtils.isBlank(periodValue)) {
            throw new ServiceException("统计周期不能为空");
        }
        String v = periodValue.trim();
        try {
            switch (templateCode) {
                case DAILY -> {
                    Matcher m = P_DAY.matcher(v);
                    if (!m.matches()) {
                        throw new ServiceException("日报周期格式应为 yyyy-MM-dd");
                    }
                    LocalDate d = LocalDate.parse(v);
                    return new LocalDate[]{d, d};
                }
                case WEEKLY -> {
                    Matcher m = P_WEEK.matcher(v);
                    if (!m.matches()) {
                        throw new ServiceException("周报周期格式应为 yyyy-Www");
                    }
                    int y = Integer.parseInt(m.group(1));
                    int w = Integer.parseInt(m.group(2));
                    if (w < 1 || w > 53) {
                        throw new ServiceException("周数应在 01–53 之间");
                    }
                    LocalDate start = LocalDate.of(y, 1, 4).with(IsoFields.WEEK_OF_WEEK_BASED_YEAR, w)
                        .with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
                    return new LocalDate[]{start, start.plusDays(6)};
                }
                case MONTHLY -> {
                    Matcher m = P_MONTH.matcher(v);
                    if (!m.matches()) {
                        throw new ServiceException("月报周期格式应为 yyyy-MM");
                    }
                    YearMonth ym = YearMonth.parse(v);
                    return new LocalDate[]{ym.atDay(1), ym.atEndOfMonth()};
                }
                case QUARTERLY -> {
                    Matcher m = P_QUARTER.matcher(v);
                    if (!m.matches()) {
                        throw new ServiceException("季报周期格式应为 yyyy-Qn");
                    }
                    int y = Integer.parseInt(m.group(1));
                    int q = Integer.parseInt(m.group(2));
                    LocalDate start = LocalDate.of(y, (q - 1) * 3 + 1, 1);
                    return new LocalDate[]{start, start.plusMonths(3).minusDays(1)};
                }
                case TOPIC -> {
                    Matcher m = P_TOPIC.matcher(v);
                    if (!m.matches()) {
                        throw new ServiceException("专题周期格式应为 yyyyMMdd-yyyyMMdd");
                    }
                    LocalDate s = LocalDate.parse(m.group(1), F8);
                    LocalDate e = LocalDate.parse(m.group(2), F8);
                    if (e.isBefore(s)) {
                        throw new ServiceException("结束日期不得早于开始日期");
                    }
                    if (ChronoUnit.DAYS.between(s, e) > 365) {
                        throw new ServiceException("专题周期跨度不得超过 365 天");
                    }
                    return new LocalDate[]{s, e};
                }
                default -> throw new ServiceException("未知报告模板：" + templateCode);
            }
        } catch (ServiceException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ServiceException("统计周期格式不正确：" + v);
        }
    }

    /** 默认标题：{范围}运营{模板}（{周期}） */
    public static String defaultTitle(String templateCode, String periodValue, String scopeName) {
        String t = switch (templateCode) {
            case DAILY -> "运营日报";
            case WEEKLY -> "运营周报";
            case MONTHLY -> "运营月报";
            case QUARTERLY -> "运营季报";
            default -> "专题报告";
        };
        return scopeName + t + "（" + periodValue + "）";
    }
}
