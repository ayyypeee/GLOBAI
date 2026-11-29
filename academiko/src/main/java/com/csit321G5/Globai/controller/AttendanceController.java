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
import com.csit321G5.Globai.service.AttendanceService;

@RestController
@RequestMapping("/attendance/api")
public class AttendanceController {

    @Autowired
    AttendanceService aserv;

    @PostMapping("/saveSession")
    public List<AttendanceEntity> saveSession(@RequestBody AttendanceRequest request) {
        return aserv.saveSession(request);
    }

    @GetMapping("/getAttendanceByCourse/{code}")
    public List<AttendanceEntity> getAttendanceByCourse(@PathVariable String code) {
        return aserv.getAttendanceByCourse(code);
    }

    @GetMapping("/getAttendanceByStudent/{userid}/{code}")
    public List<AttendanceEntity> getAttendanceByStudent(@PathVariable int userid, @PathVariable String code) {
        return aserv.getAttendanceByStudent(userid, code);
    }
}