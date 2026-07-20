package ru.sfera.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity @Table(name="page_revisions")
public class PageRevision {
  @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
  @Column(nullable=false) public Long pageId;
  @Column(nullable=false) public String title;
  @Column(nullable=false, length=100000) public String content;
  @Column(nullable=false) public String author;
  @Column(nullable=false) public Instant createdAt=Instant.now();
  protected PageRevision() {}
  public PageRevision(Page page) { pageId=page.id; title=page.title; content=page.content; author=page.author; }
}
