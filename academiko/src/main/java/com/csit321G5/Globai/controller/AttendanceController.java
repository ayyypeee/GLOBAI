package com.csit321G5.Globai.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.csit321G5.Globai.dto.AttendanceRequest;
import com.csit321G5.Globai.entity.AttendanceEntity;
import com.csit321G5.Globai.security.Access;
import com.csit321G5.Globai.service.AttendanceService;

@RestController
@RequestMapping("/attendance/api")
public class AttendanceController {

    @Autowired
    Access access;

    @Autowired
    AttendanceService aserv;

    @PostMapping("/saveSession")
    public List<AttendanceEntity> saveSession(@RequestBody AttendanceRequest request) {
        access.teacherOwnsCourse(request.coursecode());
        return aserv.saveSession(request);
    }

    @GetMapping("/getAttendanceByCourse/{code}")
    public List<AttendanceEntity> getAttendanceByCourse(@PathVariable String code) {
        access.teacherOwnsCourse(code);
        return aserv.getAttendanceByCourse(code);
    }

    @GetMapping("/getAttendanceByStudent/{userid}/{code}")
    public List<AttendanceEntity> getAttendanceByStudent(@PathVariable int userid, @PathVariable String code) {
        access.student();
        access.self(userid);
        return aserv.getAttendanceByStudent(userid, code);
    }
}