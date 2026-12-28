package com.fnb.pos.common.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI fnbPosOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("F&B Chain POS & QR Ordering API")
                        .version("v0.1.0 (Week 1 Foundation)")
                        .description("REST API for Multi-branch Management, Dining Tables (QR Secrets), Master Menu with PostgreSQL JSONB Modifiers, and Branch Menu Overrides.")
                        .contact(new Contact().name("F&B POS Team")));
    }
}
