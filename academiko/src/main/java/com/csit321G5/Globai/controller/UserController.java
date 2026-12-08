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

import com.csit321G5.Globai.dto.RegisterRequest;
import com.csit321G5.Globai.entity.UserEntity;
import com.csit321G5.Globai.security.Access;
import com.csit321G5.Globai.service.UserService;

@RestController
@RequestMapping("/user/api")
public class UserController {

    @Autowired
    Access access;

    @Autowired
    UserService userv;

    @PostMapping("/postNewUser")
    public UserEntity postUser(@RequestBody RegisterRequest request) {
        return userv.postUser(request);
    }

    @PostMapping("/login")
    public UserEntity login(@RequestBody UserEntity user) {
        return userv.login(user.getUsername(), user.getPassword());
    }

    @GetMapping("/getAllUsers")
    public List<UserEntity> getAllUsers() {
        access.admin();
        return userv.getAllUsers();
    }

    @GetMapping("/getUser/{id}")
    public UserEntity getUser(@PathVariable int id) {
        access.selfOrAdmin(id);
        return userv.getUser(id);
    }

    @PutMapping("/putUserEmail")
    public UserEntity putUserEmail(@RequestParam int id, @RequestBody UserEntity newUserEmail) {
        access.selfOrAdmin(id);
        return userv.putUserEmail(id, newUserEmail);
    }

    @DeleteMapping("/deleteUser/{id}")
    public String deleteUser(@PathVariable int id) {
        access.admin();
        return userv.deleteUser(id);
    }
}      

