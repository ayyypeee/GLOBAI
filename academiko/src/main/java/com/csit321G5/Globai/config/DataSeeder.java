package com.csit321G5.Globai.config;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

import com.csit321G5.Globai.entity.UserEntity;
import com.csit321G5.Globai.repository.UserRepository;

/** Creates the built-in admin account and marks accounts made before the approval feature as approved. */
@Component
public class DataSeeder implements ApplicationRunner {

    @Autowired
    UserRepository urepo;

    @Override
    public void run(ApplicationArguments args) {
        List<UserEntity> missing = urepo.findAll().stream().filter(user -> user.getStatus() == null).toList();
        missing.forEach(user -> user.setStatus("APPROVED"));
        urepo.saveAll(missing);

        if (!urepo.existsByUsername("admin")) {
            UserEntity admin = new UserEntity("admin", new BCryptPasswordEncoder().encode("123456"), "ADMIN",
                    "Administrator", "admin@academiko.local");
            admin.setStatus("APPROVED");
            urepo.save(admin);
        }
    }
}
