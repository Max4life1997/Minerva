package ru.sfera.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.*;
import ru.sfera.domain.*;
import ru.sfera.repo.*;

@Configuration
public class AppConfig implements WebMvcConfigurer {
  @Override public void addCorsMappings(CorsRegistry registry){
    registry.addMapping("/api/**")
      .allowedOrigins("http://localhost:5173", "http://127.0.0.1:5173")
      .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
      .allowedHeaders("*");
  }
  @Bean CommandLineRunner seed(SpaceRepository spaces,PageRepository pages,PageRevisionRepository revisions){ return args->{
    var renamedPages=pages.findAll().stream().filter(page->"Команда Сферы".equals(page.author)).toList();
    renamedPages.forEach(page->page.author="Команда Minerva");
    pages.saveAll(renamedPages);
    if(spaces.count()>0) return;
    Space base=spaces.save(new Space("KB","База знаний","Всё, что нужно команде для уверенной работы"));
    Space product=spaces.save(new Space("PROD","Продукт","Решения, исследования и планы"));
    String body="<p>Мы рады, что вы стали частью нашей команды! На этой странице собрана ключевая информация, которая поможет быстрее адаптироваться, понять наши процессы и начать работать с комфортом.</p><aside>💡 Если у вас есть вопросы — обратитесь к наставнику или напишите в #help-team</aside><h2>Наша миссия</h2><p>Мы создаём продукты, которые помогают компаниям работать эффективнее и достигать большего.</p><h2>Первые шаги</h2><ul><li>Познакомьтесь с командой и вашим наставником</li><li>Настройте рабочее место и доступы</li><li>Прочитайте раздел «Что нужно знать»</li></ul><h2>Полезные ресурсы</h2><p>Процессы и регламенты · Инструменты и сервисы · Политики и безопасность</p>";
    Page welcome=pages.save(new Page(base,null,"Добро пожаловать в команду",body));
    pages.save(new Page(base,welcome,"Наши ценности","<h2>Наши ценности</h2><p>Открытость, ответственность и забота о результате.</p>"));
    pages.save(new Page(base,null,"Процесс онбординга","<h2>Первые две недели</h2><p>Пошаговый план знакомства с командой и продуктом.</p>"));
    pages.save(new Page(base,null,"Планирование спринтов","<h2>Ритм команды</h2><p>Планируем итерации раз в две недели.</p>"));
    pages.save(new Page(product,null,"Продуктовая стратегия","<h2>Фокус года</h2><p>Создаём единое пространство знаний для растущих команд.</p>"));
    revisions.save(new PageRevision(welcome));
  };}
}
