import hashlib
OLD = b"}).concat(INTEGRATED_LEARN_TOPICS);"
NEW = b""" }).concat(INTEGRATED_LEARN_TOPICS).map(topic => {
  if (topic.topic.id !== 'character') return topic;
  const motivation = INTEGRATED_LEARN_TOPICS.flatMap(item => item.lessons)
    .find(lesson => lesson.number === 105)?.sections.find(section =>
      section.heading === 'Optional PicklePsyche: Personality and Motivation');
  if (!motivation) throw Error('Reviewed PicklePsyche reference unavailable');
  return {...topic, lessons: topic.lessons.map(lesson =>
    lesson.id === 'characters-engine'
      ? {...lesson, sections: [...lesson.sections, motivation]} : lesson)};
});""".lstrip()
BASE_SHA='9f713af6cbf4317741e443387b9fabb5e998340a4fbc3c359330f9e14fbda20e'
def apply(raw):
    raw = raw.replace(b'\r\n', b'\n')
    assert hashlib.sha256(raw).hexdigest() == BASE_SHA, 'Unreviewed host baseline'
    assert raw.count(OLD)==1, 'Unexpected curriculum projection'
    return raw.replace(OLD,NEW)
