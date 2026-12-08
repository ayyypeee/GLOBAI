package com.csit321G5.Globai.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.csit321G5.Globai.security.Access;
import com.csit321G5.Globai.service.GradebookService;
import tools.jackson.databind.JsonNode;

@RestController
@RequestMapping("/gradebook/api")
public class GradebookController {

    @Autowired
    Access access;

    @Autowired
    GradebookService gbserv;

    @GetMapping("/getGradebook/{code}")
    public JsonNode getGradebook(@PathVariable String code) {
        access.teacherOwnsCourse(code);
        return gbserv.getGradebook(code);
    }

    @PutMapping("/saveGradebook/{code}")
    public JsonNode saveGradebook(@PathVariable String code, @RequestBody JsonNode body) {
        access.teacherOwnsCourse(code);
        return gbserv.saveGradebook(code, body);
    }

    @GetMapping("/getStudentGradebook/{userid}/{code}")
    public JsonNode getStudentGradebook(@PathVariable int userid, @PathVariable String code) {
        access.student();
        access.self(userid);
        return gbserv.getStudentGradebook(userid, code);
    }
}