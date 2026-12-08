package com.csit321G5.Globai.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.csit321G5.Globai.dto.RegistrationView;
import com.csit321G5.Globai.entity.StudentEntity;
import com.csit321G5.Globai.entity.TeacherEntity;
import com.csit321G5.Globai.entity.UserEntity;
import com.csit321G5.Globai.exception.ApiError;
import com.csit321G5.Globai.repository.StudentRepository;
import com.csit321G5.Globai.repository.TeacherRepository;
import com.csit321G5.Globai.repository.UserRepository;

@Service
public class AdminService {

    @Autowired
    UserRepository urepo;

    @Autowired
    StudentRepository srepo;

    @Autowired
    TeacherRepository trepo;

    /** All student and teacher registrations, newest first. The admin account itself is never listed. */
    public List<RegistrationView> getRegistrations() {
        return urepo.findAll().stream()
                .filter(user -> !"ADMIN".equals(user.getRole()))
                .sorted((a, b) -> Integer.compare(b.getUserid(), a.getUserid()))
                .map(this::toView)
                .toList();
    }

    @Transactional
    public RegistrationView approve(int id) {
        return setStatus(id, "APPROVED");
    }

    @Transactional
    public RegistrationView reject(int id) {
        return setStatus(id, "REJECTED");
    }

    private RegistrationView setStatus(int id, String status) {
        UserEntity user = urepo.findById(id).orElseThrow(() -> ApiError.notFound("User " + id + " does not exist!"));
        if ("ADMIN".equals(user.getRole())) {
            throw ApiError.badRequest("The admin account cannot be changed here.");
        }
        user.setStatus(status);
        return toView(urepo.save(user));
    }

    private RegistrationView toView(UserEntity user) {
        String status = user.getStatus() == null ? "APPROVED" : user.getStatus();
        String program = null;
        Integer yearlevel = null;
        String department = null;
        if ("STUDENT".equals(user.getRole())) {
            StudentEntity student = srepo.findByUser_Userid(user.getUserid()).orElse(null);
            if (student != null) {
                program = student.getProgram();
                yearlevel = student.getYearlevel() == 0 ? null : student.getYearlevel();
            }
        } else if ("TEACHER".equals(user.getRole())) {
            TeacherEntity teacher = trepo.findByUser_Userid(user.getUserid()).orElse(null);
            if (teacher != null) {
                department = teacher.getDepartment();
            }
        }
        return new RegistrationView(user.getUserid(), user.getUsername(), user.getFullname(), user.getEmail(),
                user.getRole(), status, program, yearlevel, department);
    }
}
