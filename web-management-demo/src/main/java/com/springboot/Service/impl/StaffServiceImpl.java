package com.springboot.Service.impl;

import com.github.pagehelper.Page;
import com.github.pagehelper.PageHelper;
import com.springboot.Service.StaffService;
import com.springboot.Utils.JwtUtils;
import com.springboot.mapper.StaffExprMapper;
import com.springboot.mapper.StaffMapper;
import com.springboot.pojo.LoginInfo;
import com.springboot.pojo.LoginRequest;
import com.springboot.pojo.PageResult;
import com.springboot.pojo.Staff;
import com.springboot.pojo.StaffExpr;
import com.springboot.pojo.StaffQueryDTO;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.CollectionUtils;


import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;


@Slf4j
@Service
public class StaffServiceImpl implements StaffService {

    @Autowired
    private StaffMapper staffMapper;

    @Autowired
    private StaffExprMapper staffExprMapper;

    //--------------原始方法
   /* @Override
    public PageResult<Staff> page(Integer page, Integer pageSize) {
        long total = staffMapper.count();
        Integer start = (page - 1) * pageSize;
        List<Staff> rows = staffMapper.list(start, pageSize);
        return new PageResult<Staff>(start,rows);
    }*/

    //--------------基于pageHelper查询
    @Override
    public PageResult<Staff> page(StaffQueryDTO query){
        // 设置分页参数，PageHelper 会对紧随其后的查询进行分页处理
        PageHelper.startPage(query.getPage(),query.getPageSize());
        // 查询员工列表；该查询会自动应用上面设置的分页条件
        List<Staff> staffList = staffMapper.page(query);
        // 将查询结果转换为 Page，以获取总记录数和当前页数据
        Page<Staff> p = (Page<Staff>)staffList;
        return new PageResult<Staff>(p.getTotal(),p.getResult());
    }

    @Transactional(rollbackFor = {Exception.class})//事务管理
    @Override
    public void insert(Staff staff) {

        staff.setCreateDate(LocalDateTime.now());
        staff.setUpdateDate(LocalDateTime.now());
        staffMapper.insert(staff);

        List<StaffExpr> exprList = staff.getExprList();
        if(!CollectionUtils.isEmpty(exprList)){
            exprList.forEach(staffExpr ->
                    staffExpr.setStaffId(staff.getId()));
            staffExprMapper.insertBatch(exprList);
        }
        //List<StaffExpr> exprList = staff.getExprList();
        //   从员工对象 staff 中取出工作经历列表，保存到 exprList 变量里。
        //•
        //if (!CollectionUtils.isEmpty(exprList)) {
        //   检查列表是否非空。如果列表是 null 或没有元素，就跳过花括号里的操作，避免无效处理。
        //•
        //exprList.forEach(staffExpr -> staffExpr.setStaffId(staff.getId()));
        //   遍历每一条工作经历，把当前员工的 ID 设置为该经历的 staffId。这样数据库中的工作经历记录就能关联到对应员工。
        //•
        //staffExprMapper.insertBatch(exprList);
        //   将处理好的工作经历列表批量插入数据库，通常比逐条插入更高效。
    }

    @Transactional(rollbackFor = {Exception.class})
    @Override
    public void delete(List<Integer> ids) {
        staffExprMapper.deleteByStaffIds(ids);

        staffMapper.deleteByIds(ids);
    }

    @Transactional(rollbackFor = {Exception.class})
    @Override
    public Staff getInfo(Integer id) {
        Staff staff = staffMapper.listById(id);
        List<StaffExpr> staffExpr = staffExprMapper.listByStaffId(id);

        if (staff != null && staffExpr != null) {
            staff.setExprList(staffExprMapper.listByStaffId(id));
        }
        return staff;
    }

    @Transactional(rollbackFor = Exception.class)
    @Override
    public void update(Staff staff) {
        staff.setUpdateDate(LocalDateTime.now());
        staffMapper.updateById(staff);

        //工作经历这块内容先删除原来的再增加新的
        staffExprMapper.deleteByStaffIds(Arrays.asList(staff.getId()));
        //Arrays.asList(staff.getId()) 是把 staff.getId() 的结果包装成一个只包含该 ID 的列表。
        List<StaffExpr> exprList = staff.getExprList();
        if(!CollectionUtils.isEmpty(exprList)){
            exprList.forEach(staffExpr -> staffExpr.setStaffId(staff.getId()));
            staffExprMapper.insertBatch(exprList);
        }
    }

    @Transactional(rollbackFor = {Exception.class})
    @Override
    public List<Staff> list() {
        List<Staff> staffList = staffMapper.list();
        return staffList;
    }

    @Override
    public List<Map<String, Object>> countStaWorkData() {
       List<Map<String,Object>> countstaWorkData = staffMapper.countStaWorkData();
       return countstaWorkData;
    }

    @Override
    public LoginInfo login(LoginRequest loginRequest) {//JWt令牌
        Staff s = staffMapper.selectByUserNameAndPassword(loginRequest.getUsername(),loginRequest.getPassword());
        if (s != null){
            log.info("登陆成功，员工信息为：{}",s);
            Map<String,Object> claims = new HashMap<>();
            claims.put("id",s.getId());
            claims.put("username",s.getUsername());
            String token = JwtUtils.GenerateTokens(String.valueOf(s.getId()), claims);
            return new LoginInfo(s.getId(),s.getUsername(),s.getName(),token);
        }
        return null;
    }

}
