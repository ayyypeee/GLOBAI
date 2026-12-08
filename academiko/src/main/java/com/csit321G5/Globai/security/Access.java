package com.csit321G5.Globai.security;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;

import com.csit321G5.Globai.entity.CourseEntity;
import com.csit321G5.Globai.entity.EnrollmentEntity;
import com.csit321G5.Globai.entity.QuizEntity;
import com.csit321G5.Globai.entity.UserEntity;
import com.csit321G5.Globai.exception.ApiError;
import com.csit321G5.Globai.repository.ConcernRepository;
import com.csit321G5.Globai.repository.CourseRepository;
import com.csit321G5.Globai.repository.EnrollmentRepository;
import com.csit321G5.Globai.repository.QuizRepository;

/**
 * Data privacy rules. Controllers call these checks before touching academic records:
 * students see only their own records, teachers only the classes they own, and the admin only manages accounts.
 */
@Component
public class Access {

    public static final String USER_ATTRIBUTE = "globai.authUser";

    @Autowired
    CourseRepository crepo;

    @Autowired
    EnrollmentRepository erepo;

    @Autowired
    QuizRepository qrepo;

    @Autowired
    ConcernRepository concrepo;

    public UserEntity user() {
        RequestAttributes attributes = RequestContextHolder.getRequestAttributes();
        Object found = attributes == null ? null : attributes.getAttribute(USER_ATTRIBUTE, RequestAttributes.SCOPE_REQUEST);
        if (!(found instanceof UserEntity)) {
            throw ApiError.unauthorized("Please log in first.");
        }
        return (UserEntity) found;
    }

    public boolean isAdmin() {
        return "ADMIN".equals(user().getRole());
    }

    public void admin() {
        if (!isAdmin()) {
            throw ApiError.forbidden("Only the admin can do that.");
        }
    }

    public void student() {
        if (!"STUDENT".equals(user().getRole())) {
            throw ApiError.forbidden("Only students can do that.");
        }
    }

    public void teacher() {
        if (!"TEACHER".equals(user().getRole())) {
            throw ApiError.forbidden("Only teachers can do that.");
        }
    }

    /** The signed-in person must be the user in the request. */
    public void self(int userid) {
        if (user().getUserid() != userid) {
            throw ApiError.forbidden("You can only access your own records.");
        }
    }

    public void selfOrAdmin(int userid) {
        if (!isAdmin()) {
            self(userid);
        }
    }

    /** The signed-in teacher must own the class. */
    public void teacherOwnsCourse(String code) {
        teacher();
        CourseEntity course = crepo.findById(code == null ? "" : code)
                .orElseThrow(() -> ApiError.notFound("Class not found."));
        if (course.getTeacher().getUser().getUserid() != user().getUserid()) {
            throw ApiError.forbidden("This is not your class.");
        }
    }

    public void teacherOwnsEnrollment(int enrollmentid) {
        EnrollmentEntity enrollment = erepo.findById(enrollmentid)
                .orElseThrow(() -> ApiError.notFound("Enrollment " + enrollmentid + " does not exist!"));
        teacherOwnsCourse(enrollment.getCourse().getCoursecode());
    }

    public void teacherOwnsQuiz(int quizid) {
        QuizEntity quiz = qrepo.findById(quizid)
                .orElseThrow(() -> ApiError.notFound("Quiz " + quizid + " does not exist!"));
        teacherOwnsCourse(quiz.getCourse().getCoursecode());
    }

    public void teacherOwnsConcern(int concernid) {
        int enrollmentid = concrepo.findById(concernid)
                .orElseThrow(() -> ApiError.notFound("Concern " + concernid + " does not exist!"))
                .getEnrollmentid();
        teacherOwnsEnrollment(enrollmentid);
    }

    /** The class teacher, or a student who joined the class. */
    public void courseMember(String code) {
        UserEntity user = user();
        if ("TEACHER".equals(user.getRole())) {
            teacherOwnsCourse(code);
        } else if (!"STUDENT".equals(user.getRole())
                || erepo.findByStudent_User_UseridAndCourse_Coursecode(user.getUserid(), code == null ? "" : code).isEmpty()) {
            throw ApiError.forbidden("You are not part of this class.");
        }
    }
}
