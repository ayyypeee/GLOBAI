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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.csit321G5.Globai.entity.CourseEntity;
import com.csit321G5.Globai.security.Access;
import com.csit321G5.Globai.service.CourseService;

@RestController
@RequestMapping("/course/api")
public class CourseController {

    @Autowired
    Access access;

    @Autowired
    CourseService cserv;

    @PostMapping("/postCourse")
    public CourseEntity postCourse(@RequestBody CourseEntity course, @RequestParam(required = false) Integer userid) {
        if (userid != null) {
            access.teacher();
            access.self(userid);
        } else {
            access.admin();
        }
        return cserv.postCourse(course, userid);
    }

    @GetMapping("/getAllCourses")
    public List<CourseEntity> getAllCourses() {
        access.admin();
        return cserv.getAllCourses();
    }

    @GetMapping("/getCoursesByTeacher/{userid}")
    public List<CourseEntity> getCoursesByTeacher(@PathVariable int userid) {
        access.teacher();
        access.self(userid);
        return cserv.getCoursesByTeacher(userid);
    }

    @PutMapping("/putCourse/{code}")
    public CourseEntity putCourse(@PathVariable String code, @RequestBody CourseEntity details) {
        access.teacherOwnsCourse(code);
        details.setTeacher(null); // a class cannot be handed to another teacher from here
        return cserv.putCourse(code, details);
    }

    @DeleteMapping("/deleteCourse/{code}")
    public String deleteCourse(@PathVariable String code) {
        access.teacherOwnsCourse(code);
        return cserv.deleteCourse(code);
    }
}