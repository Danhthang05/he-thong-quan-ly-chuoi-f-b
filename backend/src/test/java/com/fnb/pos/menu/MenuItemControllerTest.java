package com.fnb.pos.menu;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fnb.pos.common.exception.GlobalExceptionHandler;
import com.fnb.pos.menu.controller.MenuItemController;
import com.fnb.pos.menu.dto.CreateMenuItemRequest;
import com.fnb.pos.menu.dto.MenuItemResponse;
import com.fnb.pos.menu.entity.ModifierGroup;
import com.fnb.pos.menu.entity.ModifierOption;
import com.fnb.pos.menu.service.MenuItemService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(MenuItemController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(GlobalExceptionHandler.class)
class MenuItemControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private MenuItemService menuItemService;

    @Test
    void createSerializesModifiersConfigCorrectly() throws Exception {
        List<ModifierGroup> modifiers = List.of(
                new ModifierGroup("size", "Chọn size", true, 1, 1, List.of(
                        new ModifierOption("M", "Size M", 0, true),
                        new ModifierOption("L", "Size L", 10000, false)
                ))
        );
        CreateMenuItemRequest request = new CreateMenuItemRequest(
                1L, "TR-DAO", "Trà đào cam sả", "Ngon mát", 45000L, null, modifiers, 1
        );
        MenuItemResponse response = new MenuItemResponse(
                1L, 1L, "Trà & Trà sữa", "TR-DAO", "Trà đào cam sả", "Ngon mát", 45000L, null,
                modifiers, true, 1, Instant.now(), Instant.now(),
                null, null, null, null, null, 0
        );
        when(menuItemService.create(any(CreateMenuItemRequest.class))).thenReturn(response);

        mockMvc.perform(post("/api/v1/menu-items")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.modifiersConfig[0].code").value("size"))
                .andExpect(jsonPath("$.data.modifiersConfig[0].options[1].priceDelta").value(10000));
    }

    @Test
    void createWithNegativePriceDeltaReturns400() throws Exception {
        String badJson = """
                {
                  "categoryId": 1,
                  "sku": "CF-BAD",
                  "name": "Bad Drink",
                  "basePrice": 30000,
                  "modifiersConfig": [
                    {
                      "code": "size",
                      "name": "Size",
                      "required": true,
                      "minSelect": 1,
                      "maxSelect": 1,
                      "options": [{"code": "L", "label": "Large", "priceDelta": -5000, "defaultSelected": false}]
                    }
                  ]
                }
                """;

        mockMvc.perform(post("/api/v1/menu-items")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(badJson))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_ERROR"));
    }
}
