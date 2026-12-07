package com.csit321G5.Globai.service;

import java.util.HashSet;
import java.util.Set;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.csit321G5.Globai.entity.CourseEntity;
import com.csit321G5.Globai.entity.QuizAttemptEntity;
import com.csit321G5.Globai.entity.QuizBankEntity;
import com.csit321G5.Globai.exception.ApiError;
import com.csit321G5.Globai.repository.CourseRepository;
import com.csit321G5.Globai.repository.EnrollmentRepository;
import com.csit321G5.Globai.repository.QuizAttemptRepository;
import com.csit321G5.Globai.repository.QuizBankRepository;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

@Service
public class QuizBankService {

    private static final int MAX_QUIZZES_SIZE = 4_000_000;
    private static final int MAX_ATTEMPT_SIZE = 300_000;

    @Autowired
    QuizBankRepository brepo;

    @Autowired
    QuizAttemptRepository arepo;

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
            throw ApiError.badRequest("The saved quiz data is damaged.");
        }
    }

    private ArrayNode quizzesOf(String code) {
        JsonNode node = brepo.findByCourse_Coursecode(code)
                .map(b -> parse(b.getQuizzes()))
                .orElse(null);
        return node != null && node.isArray() ? (ArrayNode) node : mapper.createArrayNode();
    }

    // ---------- teacher ----------

    // every quiz and every student's attempt of the class
    public JsonNode getBank(String code) {
        ObjectNode out = mapper.createObjectNode();
        out.set("quizzes", quizzesOf(code));
        ArrayNode attempts = out.putArray("attempts");
        for (QuizAttemptEntity a : arepo.findByCourse_Coursecode(code)) {
            attempts.add(parse(a.getData()));
        }
        return out;
    }

    @Transactional
    public JsonNode saveQuizzes(String code, JsonNode body) {
        if (body == null || !body.isObject() || !body.path("quizzes").isArray()) {
            throw ApiError.badRequest("Send a valid list of quizzes.");
        }
        JsonNode list = body.path("quizzes");
        String json = list.toString();
        if (json.length() > MAX_QUIZZES_SIZE) {
            throw ApiError.badRequest("The quizzes are too large.");
        }
        CourseEntity course = crepo.findById(code).orElseThrow(() -> ApiError.notFound("Class not found."));
        QuizBankEntity bank = brepo.findByCourse_Coursecode(code).orElseGet(QuizBankEntity::new);
        bank.setCourse(course);
        bank.setQuizzes(json);
        brepo.save(bank);

        // submissions of deleted quizzes are removed too
        Set<String> ids = new HashSet<>();
        for (JsonNode q : list) {
            String id = q.path("id").textValue();
            if (id != null) {
                ids.add(id);
            }
        }
        for (QuizAttemptEntity a : arepo.findByCourse_Coursecode(code)) {
            if (!ids.contains(a.getQuizid())) {
                arepo.delete(a);
            }
        }
        return body;
    }

    // teacher: save a whole attempt (points edited, comment written)
    @Transactional
    public JsonNode saveAttempt(String code, JsonNode body) {
        if (body == null || !body.isObject() || body.toString().length() > MAX_ATTEMPT_SIZE) {
            throw ApiError.badRequest("Send a valid attempt.");
        }
        String id = body.path("id").textValue();
        String quizId = body.path("quizId").textValue();
        String studentId = body.path("studentId").textValue();
        if (id == null || id.isBlank() || id.length() > 64 || quizId == null || studentId == null) {
            throw ApiError.badRequest("The attempt is missing its ids.");
        }
        QuizAttemptEntity entity = arepo.findById(id).orElse(null);
        if (entity == null) {
            entity = new QuizAttemptEntity();
            entity.setAttemptid(id);
            entity.setCourse(crepo.findById(code).orElseThrow(() -> ApiError.notFound("Class not found.")));
        } else if (!code.equals(entity.getCourse().getCoursecode())) {
            throw ApiError.badRequest("This attempt belongs to another class.");
        }
        entity.setQuizid(quizId);
        entity.setStudentid(studentId);
        entity.setData(body.toString());
        arepo.save(entity);
        return body;
    }

    @Transactional
    public void deleteAttempt(String code, String attemptid) {
        arepo.findById(attemptid)
                .filter(a -> code.equals(a.getCourse().getCoursecode()))
                .ifPresent(arepo::delete);
    }

    // ---------- student ----------

    // published quizzes and ONLY this student's own attempts
    public JsonNode getStudentBank(int userid, String code) {
        erepo.findByStudent_User_UseridAndCourse_Coursecode(userid, code)
                .orElseThrow(() -> ApiError.notFound("You are not enrolled in this class."));

        ObjectNode out = mapper.createObjectNode();
        ArrayNode quizzes = out.putArray("quizzes");
        for (JsonNode q : quizzesOf(code)) {
            if ("published".equals(q.path("status").textValue())) {
                quizzes.add(q);
            }
        }
        ArrayNode attempts = out.putArray("attempts");
        for (QuizAttemptEntity a : arepo.findByCourse_CoursecodeAndStudentid(code, String.valueOf(userid))) {
            attempts.add(parse(a.getData()));
        }
        return out;
    }

    // student: save answers while taking, or submit. Points edited by the teacher can never be set here.
    @Transactional
    public JsonNode saveStudentAttempt(int userid, String code, JsonNode body) {
        erepo.findByStudent_User_UseridAndCourse_Coursecode(userid, code)
                .orElseThrow(() -> ApiError.notFound("You are not enrolled in this class."));
        if (body == null || !body.isObject() || body.toString().length() > MAX_ATTEMPT_SIZE) {
            throw ApiError.badRequest("Send a valid attempt.");
        }
        String id = body.path("id").textValue();
        String quizId = body.path("quizId").textValue();
        if (id == null || id.isBlank() || id.length() > 64 || quizId == null) {
            throw ApiError.badRequest("The attempt is missing its ids.");
        }

        boolean available = false;
        for (JsonNode q : quizzesOf(code)) {
            if (quizId.equals(q.path("id").textValue()) && "published".equals(q.path("status").textValue())) {
                available = true;
            }
        }
        if (!available) {
            throw ApiError.notFound("This quiz is not available.");
        }

        String sid = String.valueOf(userid);
        long now = System.currentTimeMillis();
        QuizAttemptEntity entity = arepo.findById(id).orElse(null);
        ObjectNode existing = null;

        if (entity != null) {
            if (!sid.equals(entity.getStudentid()) || !code.equals(entity.getCourse().getCoursecode())) {
                throw ApiError.badRequest("This attempt is not yours.");
            }
            existing = (ObjectNode) parse(entity.getData());
            if ("submitted".equals(existing.path("status").textValue())) {
                throw ApiError.badRequest("You already submitted this quiz.");
            }
        } else {
            for (QuizAttemptEntity other : arepo.findByCourse_CoursecodeAndStudentid(code, sid)) {
                if (quizId.equals(other.getQuizid())) {
                    throw ApiError.conflict("You already started this quiz.");
                }
            }
            entity = new QuizAttemptEntity();
            entity.setAttemptid(id);
            entity.setCourse(crepo.findById(code).orElseThrow(() -> ApiError.notFound("Class not found.")));
        }

        long startedAt = existing != null
                ? existing.path("startedAt").asLong(now)
                : body.path("startedAt").asLong(now);
        if (startedAt > now) {
            startedAt = now;
        }
        boolean submit = "submitted".equals(body.path("status").textValue());

        ObjectNode out = mapper.createObjectNode();
        out.put("id", id);
        out.put("quizId", quizId);
        out.put("studentId", sid);
        out.put("studentName", body.path("studentName").textValue());
        out.put("startedAt", startedAt);
        out.put("status", submit ? "submitted" : "in_progress");
        if (submit) {
            out.put("submittedAt", now);
        }
        JsonNode answers = body.path("answers");
        out.set("answers", answers.isObject() ? answers : mapper.createObjectNode());
        out.set("overrides", mapper.createObjectNode());

        entity.setQuizid(quizId);
        entity.setStudentid(sid);
        entity.setData(out.toString());
        arepo.save(entity);
        return out;
    }
}
//new