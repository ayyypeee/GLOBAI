package com.csit321G5.Globai.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.csit321G5.Globai.dto.QuizRequest;
import com.csit321G5.Globai.dto.QuizResultRequest;
import com.csit321G5.Globai.dto.QuizView;
import com.csit321G5.Globai.entity.QuizEntity;
import com.csit321G5.Globai.entity.QuizResultEntity;
import com.csit321G5.Globai.security.Access;
import com.csit321G5.Globai.service.QuizService;

@RestController
@RequestMapping("/quiz/api")
public class QuizController {

    @Autowired
    Access access;

    @Autowired
    QuizService qserv;

    @PostMapping("/postQuiz")
    public QuizEntity postQuiz(@RequestBody QuizRequest request) {
        access.teacherOwnsCourse(request.coursecode());
        return qserv.postQuiz(request);
    }

    @GetMapping("/getQuizzesByCourse/{code}")
    public List<QuizEntity> getQuizzesByCourse(@PathVariable String code) {
        access.teacherOwnsCourse(code);
        return qserv.getQuizzesByCourse(code);
    }

    @PutMapping("/putQuiz/{id}")
    public QuizEntity putQuiz(@PathVariable int id, @RequestBody QuizRequest request) {
        access.teacherOwnsQuiz(id);
        return qserv.putQuiz(id, request);
    }

    @DeleteMapping("/deleteQuiz/{id}")
    public String deleteQuiz(@PathVariable int id) {
        access.teacherOwnsQuiz(id);
        return qserv.deleteQuiz(id);
    }

    @GetMapping("/getResultsByCourse/{code}")
    public List<QuizResultEntity> getResultsByCourse(@PathVariable String code) {
        access.teacherOwnsCourse(code);
        return qserv.getResultsByCourse(code);
    }

    @PostMapping("/saveResult")
    public QuizResultEntity saveResult(@RequestBody QuizResultRequest request) {
        access.teacherOwnsQuiz(request.quizid());
        return qserv.saveResult(request);
    }

    @GetMapping("/getQuizzesByStudent/{userid}/{code}")
    public List<QuizView> getQuizzesByStudent(@PathVariable int userid, @PathVariable String code) {
        access.student();
        access.self(userid);
        return qserv.getQuizzesByStudent(userid, code);
    }
}