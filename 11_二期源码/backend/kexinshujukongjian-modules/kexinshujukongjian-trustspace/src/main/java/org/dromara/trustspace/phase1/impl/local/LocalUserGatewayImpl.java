package org.dromara.trustspace.phase1.impl.local;

import lombok.RequiredArgsConstructor;
import org.dromara.common.core.utils.StringUtils;
import org.dromara.trustspace.phase1.dto.P1UserDTO;
import org.dromara.trustspace.phase1.gateway.Phase1UserGateway;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

/**
 * 一期用户适配 · 本地实现（读 RuoYi sys_user / sys_dept）
 * <p>
 * 版本：v2.0.0-m0  创建：AI研发  日期：2026-12-11
 *
 * @author 蚂蚁
 */
@Service
@RequiredArgsConstructor
@ConditionalOnProperty(prefix = "trustspace.phase1", name = "mode", havingValue = "local", matchIfMissing = true)
public class LocalUserGatewayImpl implements Phase1UserGateway {

    private final JdbcTemplate jdbcTemplate;

    private static final String BASE = "select u.user_id, u.user_name, u.nick_name, u.phonenumber, u.dept_id, d.dept_name "
        + "from sys_user u left join sys_dept d on d.dept_id = u.dept_id where u.del_flag = '0' and u.status = '0' ";

    @Override
    public List<P1UserDTO> search(String keyword, Long deptId) {
        StringBuilder sql = new StringBuilder(BASE);
        List<Object> args = new ArrayList<>();
        if (StringUtils.isNotBlank(keyword)) {
            sql.append("and (u.nick_name like ? or u.user_name like ? or u.phonenumber like ?) ");
            String kw = "%" + keyword + "%";
            args.add(kw);
            args.add(kw);
            args.add(kw);
        }
        if (deptId != null) {
            sql.append("and u.dept_id = ? ");
            args.add(deptId);
        }
        sql.append("order by u.user_id limit 50");
        return jdbcTemplate.query(sql.toString(), (rs, i) -> map(rs.getLong(1), rs.getString(2), rs.getString(3), rs.getString(4),
            rs.getObject(5) == null ? null : rs.getLong(5), rs.getString(6)), args.toArray());
    }

    @Override
    public P1UserDTO getById(Long userId) {
        List<P1UserDTO> list = jdbcTemplate.query(BASE + "and u.user_id = ?", (rs, i) -> map(rs.getLong(1), rs.getString(2), rs.getString(3),
            rs.getString(4), rs.getObject(5) == null ? null : rs.getLong(5), rs.getString(6)), userId);
        return list.isEmpty() ? null : list.get(0);
    }

    @Override
    public boolean exists(Long userId) {
        return getById(userId) != null;
    }

    private P1UserDTO map(Long id, String userName, String nick, String phone, Long deptId, String deptName) {
        P1UserDTO d = new P1UserDTO();
        d.setUserId(id);
        d.setUserName(userName);
        d.setNickName(nick);
        d.setPhone(phone);
        d.setDeptId(deptId);
        d.setDeptName(deptName);
        return d;
    }
}
