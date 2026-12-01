package com.csit321G5.Globai.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.csit321G5.Globai.entity.CourseEntity;
import com.csit321G5.Globai.entity.EnrollmentEntity;
import com.csit321G5.Globai.entity.GradebookEntity;
import com.csit321G5.Globai.exception.ApiError;
import com.csit321G5.Globai.repository.CourseRepository;
import com.csit321G5.Globai.repository.EnrollmentRepository;
import com.csit321G5.Globai.repository.GradebookRepository;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ObjectNode;

@Service
public class GradebookService {

    private static final int MAX_SIZE = 2_000_000;

    @Autowired
    GradebookRepository grepo;

    @Autowired
    CourseRepository crepo;

    @Autowired
    EnrollmentRepository erepo;

    @Autowired
    ObjectMapper mapper;

    private JsonNode parse(String json) {
        try {
            return mapper.readTree(json);
        } catch (JacksonException e) {
            throw ApiError.badRequest("The saved gradebook is damaged.");
        }
    }

    // teacher: the full gradebook, or an empty object when nothing is saved yet
    public JsonNode getGradebook(String code) {
        return grepo.findByCourse_Coursecode(code)
                .map(g -> parse(g.getData()))
                .orElseGet(mapper::createObjectNode);
    }

    @Transactional
    public JsonNode saveGradebook(String code, JsonNode body) {
        if (body == null || !body.isObject() || !body.has("config")) {
            throw ApiError.badRequest("Send a valid gradebook.");
        }
        String json = body.toString();
        if (json.length() > MAX_SIZE) {
            throw ApiError.badRequest("The gradebook is too large.");
        }
        CourseEntity course = crepo.findById(code).orElseThrow(() -> ApiError.notFound("Class not found."));
        GradebookEntity book = grepo.findByCourse_Coursecode(code).orElseGet(GradebookEntity::new);
        book.setCourse(course);
        book.setData(json);
        grepo.save(book);
        return body;
    }

    // student: the setup plus ONLY their own scores, so classmates' grades are never sent
    public JsonNode getStudentGradebook(int userid, String code) {
        EnrollmentEntity enrollment = erepo.findByStudent_User_UseridAndCourse_Coursecode(userid, code)
                .orElseThrow(() -> ApiError.notFound("You are not enrolled in this class."));

        ObjectNode out = mapper.createObjectNode();
        GradebookEntity book = grepo.findByCourse_Coursecode(code).orElse(null);
        if (book == null) {
            out.put("published", false);
            return out;
        }

        JsonNode all = parse(book.getData());
        String key = String.valueOf(enrollment.getEnrollmentid());
        JsonNode mine = all.path("scores").path(key);
        out.put("published", true);
        out.set("config", all.path("config"));
        out.set("activities", all.path("activities"));
        out.set("scores", mine.isObject() ? mine : mapper.createObjectNode());
        out.put("extra", all.path("extra").path(key).asDouble(0));
        return out;
    }
}