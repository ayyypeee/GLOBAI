package com.csit321G5.Globai.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.csit321G5.Globai.security.Access;
import com.csit321G5.Globai.service.QuizBankService;
import tools.jackson.databind.JsonNode;

@RestController
@RequestMapping("/quizbank/api")
public class QuizBankController {

    @Autowired
    Access access;

    @Autowired
    QuizBankService qbserv;

    // teacher
    @GetMapping("/getBank/{code}")
    public JsonNode getBank(@PathVariable String code) {
        access.teacherOwnsCourse(code);
        return qbserv.getBank(code);
    }

    @PutMapping("/saveQuizzes/{code}")
    public JsonNode saveQuizzes(@PathVariable String code, @RequestBody JsonNode body) {
        access.teacherOwnsCourse(code);
        return qbserv.saveQuizzes(code, body);
    }

    @PutMapping("/saveAttempt/{code}")
    public JsonNode saveAttempt(@PathVariable String code, @RequestBody JsonNode body) {
        access.teacherOwnsCourse(code);
        return qbserv.saveAttempt(code, body);
    }

    @DeleteMapping("/deleteAttempt/{code}/{attemptid}")
    public void deleteAttempt(@PathVariable String code, @PathVariable String attemptid) {
        access.teacherOwnsCourse(code);
        qbserv.deleteAttempt(code, attemptid);
    }

    // student
    @GetMapping("/getStudentBank/{userid}/{code}")
    public JsonNode getStudentBank(@PathVariable int userid, @PathVariable String code) {
        access.student();
        access.self(userid);
        return qbserv.getStudentBank(userid, code);
    }

    @PutMapping("/saveStudentAttempt/{userid}/{code}")
    public JsonNode saveStudentAttempt(@PathVariable int userid, @PathVariable String code,
            @RequestBody JsonNode body) {
        access.student();
        access.self(userid);
        return qbserv.saveStudentAttempt(userid, code, body);
    }
}