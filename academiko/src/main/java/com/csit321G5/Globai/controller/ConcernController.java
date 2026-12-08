package com.csit321G5.Globai.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.csit321G5.Globai.dto.ConcernReply;
import com.csit321G5.Globai.dto.ConcernRequest;
import com.csit321G5.Globai.entity.ConcernEntity;
import com.csit321G5.Globai.security.Access;
import com.csit321G5.Globai.service.ConcernService;

@RestController
@RequestMapping("/concern/api")
public class ConcernController {

    @Autowired
    Access access;

    @Autowired
    ConcernService cserv;

    @PostMapping("/postConcern")
    public ConcernEntity postConcern(@RequestParam int userid, @RequestParam String code,
            @RequestBody ConcernRequest request) {
        access.student();
        access.self(userid);
        return cserv.postConcern(userid, code, request);
    }

    @GetMapping("/getConcernsByCourse/{code}")
    public List<ConcernEntity> getConcernsByCourse(@PathVariable String code) {
        access.teacherOwnsCourse(code);
        return cserv.getConcernsByCourse(code);
    }

    @GetMapping("/getConcernsByStudent/{userid}/{code}")
    public List<ConcernEntity> getConcernsByStudent(@PathVariable int userid, @PathVariable String code) {
        access.student();
        access.self(userid);
        return cserv.getConcernsByStudent(userid, code);
    }

    @PutMapping("/replyConcern/{id}")
    public ConcernEntity replyConcern(@PathVariable int id, @RequestBody ConcernReply details) {
        access.teacherOwnsConcern(id);
        return cserv.replyConcern(id, details);
    }
}