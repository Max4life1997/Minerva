package ru.sfera.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties={
  "spring.datasource.url=jdbc:h2:mem:sfera-test;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
  "spring.jpa.hibernate.ddl-auto=create-drop"
})
@AutoConfigureMockMvc
class SferaControllerTest {
  @Autowired MockMvc mvc;
  @Autowired ObjectMapper mapper;

  @Test void returnsSeededSpacesAndPages() throws Exception {
    mvc.perform(get("/api/spaces"))
      .andExpect(status().isOk()).andExpect(jsonPath("$",hasSize(2)))
      .andExpect(jsonPath("$[0].name",is("База знаний")));
    mvc.perform(get("/api/spaces/1/pages"))
      .andExpect(status().isOk()).andExpect(jsonPath("$",hasSize(greaterThanOrEqualTo(4))))
      .andExpect(jsonPath("$[0].spaceId",is(1)));
  }

  @Test void createUpdateSearchAndRevisionFlow() throws Exception {
    String createdJson=mvc.perform(post("/api/spaces/1/pages").contentType(MediaType.APPLICATION_JSON)
        .content("{\"title\":\"Архитектура поиска\",\"content\":\"<p>Индекс и запросы</p>\",\"author\":\"Тест\"}"))
      .andExpect(status().isCreated()).andExpect(jsonPath("$.version",is(0)))
      .andExpect(jsonPath("$.spaceId",is(1)))
      .andReturn().getResponse().getContentAsString();
    JsonNode created=mapper.readTree(createdJson);long id=created.get("id").asLong();

    mvc.perform(put("/api/pages/{id}",id).contentType(MediaType.APPLICATION_JSON)
        .content("{\"title\":\"Архитектура поиска v2\",\"content\":\"<p>Полнотекстовый индекс</p>\",\"author\":\"Тест\",\"version\":0}"))
      .andExpect(status().isOk()).andExpect(jsonPath("$.version",is(1)))
      .andExpect(jsonPath("$.title",is("Архитектура поиска v2")));

    mvc.perform(get("/api/search").param("q","Полнотекстовый"))
      .andExpect(status().isOk()).andExpect(jsonPath("$[0].id",is((int)id)));
    mvc.perform(get("/api/pages/{id}/revisions",id))
      .andExpect(status().isOk()).andExpect(jsonPath("$",hasSize(2)));
  }

  @Test void rejectsStaleVersion() throws Exception {
    String createdJson=mvc.perform(post("/api/spaces/1/pages").contentType(MediaType.APPLICATION_JSON)
        .content("{\"title\":\"Конфликт\",\"content\":\"<p>A</p>\"}"))
      .andReturn().getResponse().getContentAsString();
    long id=mapper.readTree(createdJson).get("id").asLong();
    mvc.perform(put("/api/pages/{id}",id).contentType(MediaType.APPLICATION_JSON)
        .content("{\"title\":\"Конфликт\",\"content\":\"<p>B</p>\",\"version\":7}"))
      .andExpect(status().isConflict()).andExpect(jsonPath("$.message",containsString("другим пользователем")));
  }

  @Test void validatesTitleAndMissingResources() throws Exception {
    mvc.perform(post("/api/spaces/1/pages").contentType(MediaType.APPLICATION_JSON)
        .content("{\"title\":\" \",\"content\":\"\"}"))
      .andExpect(status().isBadRequest());
    mvc.perform(get("/api/pages/999999")).andExpect(status().isNotFound());
  }

  @Test void archivesAndRestoresSpace() throws Exception {
    mvc.perform(put("/api/spaces/1").contentType(MediaType.APPLICATION_JSON).content("{\"archived\":true}"))
      .andExpect(status().isOk()).andExpect(jsonPath("$.archived",is(true)));
    mvc.perform(get("/api/spaces"))
      .andExpect(status().isOk()).andExpect(jsonPath("$[0].archived",is(true)));
    mvc.perform(put("/api/spaces/1").contentType(MediaType.APPLICATION_JSON).content("{\"archived\":false}"))
      .andExpect(status().isOk()).andExpect(jsonPath("$.archived",is(false)));
  }

  @Test void createsFolderAndNestedPage() throws Exception {
    String folderJson=mvc.perform(post("/api/spaces/1/pages").contentType(MediaType.APPLICATION_JSON)
        .content("{\"title\":\"Документы\",\"folder\":true}"))
      .andExpect(status().isCreated()).andExpect(jsonPath("$.folder",is(true)))
      .andReturn().getResponse().getContentAsString();
    long folderId=mapper.readTree(folderJson).get("id").asLong();
    mvc.perform(post("/api/spaces/1/pages").contentType(MediaType.APPLICATION_JSON)
        .content("{\"title\":\"Регламент\",\"parentId\":"+folderId+"}"))
      .andExpect(status().isCreated()).andExpect(jsonPath("$.parentId",is((int)folderId)))
      .andExpect(jsonPath("$.folder",is(false)));
  }

  @Test void allowsWriteRequestsFromBothLocalDevelopmentHosts() throws Exception {
    for (String origin : new String[]{"http://localhost:5173", "http://127.0.0.1:5173"}) {
      for (String method : new String[]{"POST", "PUT", "DELETE"}) {
        mvc.perform(options("/api/pages/1")
            .header("Origin", origin)
            .header("Access-Control-Request-Method", method)
            .header("Access-Control-Request-Headers", "content-type"))
          .andExpect(status().isOk())
          .andExpect(header().string("Access-Control-Allow-Origin", origin))
          .andExpect(header().string("Access-Control-Allow-Methods", containsString(method)));
      }
    }
  }
}
