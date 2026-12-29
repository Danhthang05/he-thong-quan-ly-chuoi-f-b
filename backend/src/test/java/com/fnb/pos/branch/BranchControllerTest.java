package com.fnb.pos.branch;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fnb.pos.branch.controller.BranchController;
import com.fnb.pos.branch.dto.BranchResponse;
import com.fnb.pos.branch.dto.CreateBranchRequest;
import com.fnb.pos.branch.service.BranchService;
import com.fnb.pos.common.exception.GlobalExceptionHandler;
import com.fnb.pos.common.exception.ResourceNotFoundException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(BranchController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(GlobalExceptionHandler.class)
class BranchControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private BranchService branchService;

    @Test
    void createReturns201WithEnvelope() throws Exception {
        CreateBranchRequest request = new CreateBranchRequest("HN-CG-01", "KafeFlow", "125 Xuan Thuy", "024123456");
        BranchResponse response = new BranchResponse(1L, "HN-CG-01", "KafeFlow", "125 Xuan Thuy", "024123456", true, Instant.now(), Instant.now());
        when(branchService.create(any(CreateBranchRequest.class))).thenReturn(response);

        mockMvc.perform(post("/api/v1/branches")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.code").value("HN-CG-01"));
    }

    @Test
    void createInvalidPayloadReturns400WithFieldErrors() throws Exception {
        String invalidJson = """
                {"code":"invalid code!","name":"","address":""}
                """;

        mockMvc.perform(post("/api/v1/branches")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidJson))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.fieldErrors.code").exists())
                .andExpect(jsonPath("$.fieldErrors.name").exists())
                .andExpect(jsonPath("$.fieldErrors.address").exists());
    }

    @Test
    void getMissingReturns404() throws Exception {
        when(branchService.getById(404L)).thenThrow(new ResourceNotFoundException("Branch not found with id: 404"));

        mockMvc.perform(get("/api/v1/branches/404"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errorCode").value("NOT_FOUND"));
    }
}
