package com.csit321G5.Globai.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.csit321G5.Globai.dto.GradeRequest;
import com.csit321G5.Globai.entity.GradeEntity;
import com.csit321G5.Globai.security.Access;
import com.csit321G5.Globai.service.GradeService;

@RestController
@RequestMapping("/grade/api")
public class GradeController {

    @Autowired
    Access access;

    @Autowired
    GradeService gserv;

    @PostMapping("/saveGrade")
    public GradeEntity saveGrade(@RequestBody GradeRequest request) {
        access.teacherOwnsEnrollment(request.enrollmentid());
        return gserv.saveGrade(request);
    }

    @GetMapping("/getGradesByCourse/{code}")
    public List<GradeEntity> getGradesByCourse(@PathVariable String code) {
        access.teacherOwnsCourse(code);
        return gserv.getGradesByCourse(code);
    }

    @GetMapping("/getGradesByStudent/{userid}/{code}")
    public List<GradeEntity> getGradesByStudent(@PathVariable int userid, @PathVariable String code) {
        access.student();
        access.self(userid);
        return gserv.getGradesByStudent(userid, code);
    }
}