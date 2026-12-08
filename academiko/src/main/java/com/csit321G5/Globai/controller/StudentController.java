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

import com.csit321G5.Globai.entity.StudentEntity;
import com.csit321G5.Globai.security.Access;
import com.csit321G5.Globai.service.StudentService;

@RestController
@RequestMapping("/student/api")
public class StudentController {

    @Autowired
    Access access;

    @Autowired
    StudentService sserv;

    @PostMapping("/postStudent")
    public StudentEntity postStudent(@RequestBody StudentEntity student) {
        access.admin();
        return sserv.postStudent(student);
    }

    @GetMapping("/getAllStudents")
    public List<StudentEntity> getAllStudents() {
        access.admin();
        return sserv.getAllStudents();
    }

    @PutMapping("/putStudent/{id}")
    public StudentEntity putStudent(@PathVariable int id, @RequestBody StudentEntity details) {
        access.admin();
        return sserv.putStudent(id, details);
    }

    @DeleteMapping("/deleteStudent/{id}")
    public String deleteStudent(@PathVariable int id) {
        access.admin();
        return sserv.deleteStudent(id);
    }
}