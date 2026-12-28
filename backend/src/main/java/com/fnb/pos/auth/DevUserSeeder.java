package com.fnb.pos.auth;

import com.fnb.pos.branch.entity.Branch;
import com.fnb.pos.branch.repository.BranchRepository;
import com.fnb.pos.user.entity.Role;
import com.fnb.pos.user.entity.User;
import com.fnb.pos.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Profile("dev")
public class DevUserSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevUserSeeder.class);

    private final UserRepository userRepository;
    private final BranchRepository branchRepository;
    private final PasswordEncoder passwordEncoder;

    public DevUserSeeder(
            UserRepository userRepository,
            BranchRepository branchRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.branchRepository = branchRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        seedUser(null, "admin", "admin@kafeflow.vn", "admin123", "Chủ chuỗi (Super Admin)", Role.SUPER_ADMIN);

        Branch hn = branchRepository.findAll().stream()
                .filter(b -> "HN-CG-01".equalsIgnoreCase(b.getCode()))
                .findFirst().orElse(null);
        Branch hcm = branchRepository.findAll().stream()
                .filter(b -> "HCM-Q1-01".equalsIgnoreCase(b.getCode()))
                .findFirst().orElse(null);

        if (hn != null) {
            seedUser(hn, "manager_hn", "manager.hn@kafeflow.vn", "staff123", "Quản lý Cầu Giấy", Role.BRANCH_MANAGER);
            seedUser(hn, "cashier_hn", "cashier.hn@kafeflow.vn", "staff123", "Thu ngân Cầu Giấy", Role.CASHIER);
            seedUser(hn, "kitchen_hn", "kitchen.hn@kafeflow.vn", "staff123", "Bếp / Bar Cầu Giấy", Role.KITCHEN_STAFF);
        }
        if (hcm != null) {
            seedUser(hcm, "cashier_hcm", "cashier.hcm@kafeflow.vn", "staff123", "Thu ngân Quận 1", Role.CASHIER);
            seedUser(hcm, "kitchen_hcm", "kitchen.hcm@kafeflow.vn", "staff123", "Bếp / Bar Quận 1", Role.KITCHEN_STAFF);
        }
    }

    private void seedUser(Branch branch, String username, String email, String rawPassword, String fullName, Role role) {
        if (userRepository.existsByUsernameIgnoreCase(username)) {
            return;
        }
        User user = new User(branch, username, email, passwordEncoder.encode(rawPassword), fullName, role);
        userRepository.save(user);
        log.info("Seeded dev user '{}' ({})", username, role);
    }
}
