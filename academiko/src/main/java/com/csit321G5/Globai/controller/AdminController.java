package com.csit321G5.Globai.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.csit321G5.Globai.dto.RegistrationView;
import com.csit321G5.Globai.security.Access;
import com.csit321G5.Globai.service.AdminService;

@RestController
@RequestMapping("/admin/api")
public class AdminController {

    @Autowired
    AdminService aserv;

    @Autowired
    Access access;

    @GetMapping("/getRegistrations")
    public List<RegistrationView> getRegistrations() {
        access.admin();
        return aserv.getRegistrations();
    }

    @PutMapping("/approveUser/{id}")
    public RegistrationView approveUser(@PathVariable int id) {
        access.admin();
        return aserv.approve(id);
    }

    @PutMapping("/rejectUser/{id}")
    public RegistrationView rejectUser(@PathVariable int id) {
        access.admin();
        return aserv.reject(id);
    }
}
