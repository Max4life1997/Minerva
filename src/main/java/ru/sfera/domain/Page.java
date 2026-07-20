package ru.sfera.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity @Table(name="pages", indexes={@Index(name="idx_page_space", columnList="space_id"), @Index(name="idx_page_parent", columnList="parent_id")})
public class Page {
  @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
  @ManyToOne(optional=false, fetch=FetchType.LAZY) public Space space;
  @ManyToOne(fetch=FetchType.LAZY) public Page parent;
  @Column(nullable=false) public String title;
  @Column(nullable=false, length=100000) public String content="";
  @Column(nullable=false, columnDefinition="boolean default false") public boolean folder=false;
  @Column(nullable=false) public String author="Команда Minerva";
  @Column(nullable=false) public Instant createdAt=Instant.now();
  @Column(nullable=false) public Instant updatedAt=Instant.now();
  @Version public long version;
  protected Page() {}
  public Page(Space space, Page parent, String title, String content) { this.space=space; this.parent=parent; this.title=title; this.content=content; }
  public Long getId() { return id; }
}
