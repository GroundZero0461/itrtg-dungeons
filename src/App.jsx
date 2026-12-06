import React, {
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import "./App.css";

const DUNGEONS = [
  "Scrapyard",
  "Water Temple",
  "Volcano",
  "Mountain",
  "Forest",
];

const PET_CLASSES = [
  "Adventurer",
  "Alchemist",
  "Assassin",
  "Blacksmith",
  "Defender",
  "Mage",
  "None",
  "Rogue",
  "Supporter",
];

const DUNGEON_EVENTS = {
  Scrapyard: [
    { depth: 1, name: "Cursed Chest", requirements: [{ type: "class", value: "Rogue", count: 1 }] },
    { depth: 2, name: "Treasure", requirements: [{ type: "class", value: "Rogue", count: 1 }] },
    { depth: 3, name: "Floating Shrine", requirements: [{ type: "element", value: "Wind", count: 2 }] },
    { depth: 3, name: "Monster Prodigy", requirements: [{ type: "class", value: "Assassin", count: 2 }] },
  ],
  "Water Temple": [
    { depth: 1, name: "Deep Sea Treasure", requirements: [{ type: "element", value: "Water", count: 3 }] },
    { depth: 1, name: "Unattended Weapons", requirements: [{ type: "class", value: "Blacksmith", count: 1 }] },
    { depth: 2, name: "Hidden Library", requirements: [{ type: "class", value: "Supporter", count: 2 }] },
    { depth: 2, name: "Treasure", requirements: [{ type: "class", value: "Rogue", count: 1 }] },
    { depth: 3, name: "Hidden Library", requirements: [{ type: "class", value: "Supporter", count: 2 }] },
    { depth: 3, name: "Deep Sea Treasure", requirements: [{ type: "element", value: "Water", count: 3 }] },
  ],
  Volcano: [
    { depth: 1, name: "Lava Filled Corridor", requirements: [{ type: "element", value: "Fire", count: 3 }] },
    { depth: 1, name: "Burning Weapons", requirements: [{ type: "element", value: "Fire", count: 1 }, { type: "class", value: "Blacksmith", count: 1 }] },
    { depth: 2, name: "Lava Filled Corridor", requirements: [{ type: "element", value: "Fire", count: 3 }] },
    { depth: 2, name: "Cursed Chest", requirements: [{ type: "class", value: "Rogue", count: 1 }] },
    { depth: 3, name: "Spikes", requirements: [{ type: "class", value: "Rogue", count: 1 }] },
    { depth: 3, name: "Lava Filled Corridor", requirements: [{ type: "element", value: "Fire", count: 3 }] },
    { depth: 3, name: "Burning Weapons", requirements: [{ type: "element", value: "Fire", count: 1 }, { type: "class", value: "Blacksmith", count: 1 }] },
  ],
  Mountain: [
    { depth: 1, name: "Floating Shrine", requirements: [{ type: "element", value: "Wind", count: 2 }] },
    { depth: 1, name: "Unattended Weapons", requirements: [{ type: "class", value: "Blacksmith", count: 1 }] },
    { depth: 2, name: "Crushing Landslide", requirements: [{ type: "class", value: "Defender", count: 2 }] },
    { depth: 2, name: "Treasure", requirements: [{ type: "class", value: "Rogue", count: 1 }] },
    { depth: 3, name: "Spikes", requirements: [{ type: "class", value: "Rogue", count: 1 }] },
    { depth: 3, name: "Portal From Beyond", requirements: [{ type: "element", value: "Neutral", count: 2 }, { type: "class", value: "Mage", count: 1 }] },
    { depth: 3, name: "Crushing Landslide", requirements: [{ type: "class", value: "Defender", count: 2 }] },
  ],
  Forest: [
    { depth: 2, name: "Treasure", requirements: [{ type: "class", value: "Rogue", count: 1 }] },
    { depth: 3, name: "Monster Prodigy", requirements: [{ type: "class", value: "Assassin", count: 2 }] },
  ],
};

const STORAGE_KEY = "itrtg-pet-manager-v1";

function parseExport(text) {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) throw new Error("No pet data found.");

  const headers = lines[0].split(";").map(x => x.trim());
  const index = Object.fromEntries(headers.map((h, i) => [h, i]));

  const required = [
    "Name",
    "Dungeon Level",
    "Class",
    "Class Level",
    "Action",
    "Unlocked"
  ];

  for (const field of required) {
    if (index[field] === undefined) {
      throw new Error(`Missing column: ${field}`);
    }
  }

  return lines.slice(1).filter(Boolean).map((line, i) => {
    const values = line.split(";");
    const get = name => values[index[name]]?.trim() ?? "";

    const action = get("Action");

    return {
      id: `${get("Name")}-${i}`,
      name: get("Name"),
      element: get("Element"),
      dungeonLevel: get("Dungeon Level"),
      petClass: get("Class"),
      originalPetClass: get("Class"),
      classLevel: get("Class Level"),
      unlocked: get("Unlocked").toLowerCase() === "yes",
      action: DUNGEONS.includes(action) ? action : "Available",
    };
  }).filter(p => p.name);
}

function PetCard({ pet, onDragStart, onDragEnd, onDrop, onClassChange }) {
  const cardRef = useRef(null);
  const classEditButtonRef = useRef(null);
  const classMenuRef = useRef(null);
  const [editingClass, setEditingClass] = useState(false);
  const classChanged = pet.petClass !== pet.originalPetClass;

  useEffect(() => {
    if (!editingClass) return;

    function closeOnOutsidePointer(event) {
      if (!(event.target instanceof Node)) return;
      if (
        classMenuRef.current?.contains(event.target) ||
        classEditButtonRef.current?.contains(event.target)
      ) {
        return;
      }

      setEditingClass(false);
    }

    document.addEventListener("pointerdown", closeOnOutsidePointer);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
    };
  }, [editingClass]);

  return (
    <div
      ref={cardRef}
      className={`pet-card ${editingClass ? "pet-card-editing" : ""}`}
      draggable
      onDragStart={e => {
        e.dataTransfer.setData("petId", pet.id);
        onDragStart?.(pet);
      }}
      onDragEnd={() => onDragEnd?.(pet.id)}
      onDragOver={e => e.preventDefault()}
      onDrop={e => {
        e.preventDefault();
        onDrop?.(
          e.dataTransfer.getData("petId"),
          pet.id
        );
      }}
    >
      <button
        ref={classEditButtonRef}
        type="button"
        className="pet-class-edit"
        aria-label={`Change ${pet.name}'s class`}
        aria-expanded={editingClass}
        title="Change pet class"
        draggable={false}
        onDragStart={e => e.stopPropagation()}
        onClick={e => {
          e.stopPropagation();
          setEditingClass(open => !open);
        }}
      >
        ⚙
      </button>
      {editingClass && (
        <div
          ref={classMenuRef}
          className="pet-class-menu"
          onClick={e => e.stopPropagation()}
        >
          <label htmlFor={`pet-class-${pet.id}`}>Pet class</label>
          <select
            id={`pet-class-${pet.id}`}
            value={pet.petClass}
            draggable={false}
            onDragStart={e => e.stopPropagation()}
            onChange={e => {
              onClassChange?.(pet.id, e.target.value);
              setEditingClass(false);
            }}
          >
            {PET_CLASSES.map(petClass => (
              <option key={petClass} value={petClass}>{petClass}</option>
            ))}
          </select>
        </div>
      )}
      <div className="pet-image">
        <img
          src={`${import.meta.env.BASE_URL}pet-images/${encodeURIComponent(pet.name)}.png`}
          alt={`${pet.name} evolved`}
          onError={e => {
            e.currentTarget.style.display = "none";
          }}
        />
      </div>

      <div className="pet-info">
        <strong>{pet.name}</strong>
        <span>Dungeon Lv. {pet.dungeonLevel}</span>
        <span
          className={`pet-class-line ${classChanged ? "pet-class-changed" : ""}`}
          title={classChanged ? `Changed from ${pet.originalPetClass}` : undefined}
        >
          {pet.petClass} · Lv. {pet.classLevel}
        </span>
      </div>
    </div>
  );
}

function App() {
  const [pets, setPets] = useState(() => {
    try {
      const savedPets = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
      if (!Array.isArray(savedPets)) return [];

      return savedPets.map(pet => ({
        ...pet,
        originalPetClass: pet.originalPetClass ?? pet.petClass ?? "None",
      }));
    } catch {
      return [];
    }
  });

  const [importText, setImportText] = useState("");
  const [showImport, setShowImport] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [dragged, setDragged] = useState(null);
  const dropHandled = useRef(false);
  const [hideCrafters, setHideCrafters] = useState(false);
  const [hideAdventurers, setHideAdventurers] = useState(false);
  const [hideUnevolved, setHideUnevolved] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pets));
  }, [pets]);

  useEffect(() => {
    if (!dragged) return;

    let pointerY = window.innerHeight / 2;
    let animationFrame;

    function scrollAtEdges() {
      const edgeSize = Math.min(100, window.innerHeight / 3);
      const maxSpeed = 12;

      if (pointerY < edgeSize) {
        const speed = Math.min(
          maxSpeed,
          Math.ceil(maxSpeed * (edgeSize - pointerY) / edgeSize)
        );
        window.scrollBy(0, -speed);
      } else if (pointerY > window.innerHeight - edgeSize) {
        const speed = Math.min(
          maxSpeed,
          Math.ceil(
            maxSpeed * (pointerY - (window.innerHeight - edgeSize)) / edgeSize
          )
        );
        window.scrollBy(0, speed);
      }

      animationFrame = window.requestAnimationFrame(scrollAtEdges);
    }

    function trackDragPosition(event) {
      pointerY = event.clientY;
    }

    window.addEventListener("dragover", trackDragPosition, true);
    animationFrame = window.requestAnimationFrame(scrollAtEdges);

    return () => {
      window.removeEventListener("dragover", trackDragPosition, true);
      window.cancelAnimationFrame(animationFrame);
    };
  }, [dragged]);

  const teams = useMemo(() => {
    return Object.fromEntries(
      DUNGEONS.map(name => [
        name,
        pets.filter(p => p.action === name)
      ])
    );
  }, [pets]);

  const available = useMemo(() => {
    return pets.filter(
      p => p.action === "Available" && p.unlocked
    );
  }, [pets]);

  function importPets() {
    try {
      const parsed = parseExport(importText);

      if (!parsed.length) throw new Error("No valid pets found.");

      setPets(parsed);
      setError("");
      setShowImport(false);
      setImportText("");
    } catch (e) {
      setError(e.message);
    }
  }

  function movePet(sourceId, targetId) {
    if (!sourceId || sourceId === targetId) return;

    setPets(current => {
      const source = current.find(p => p.id === sourceId);
      const target = current.find(p => p.id === targetId);

      if (!source || !target) return current;

      const sourceAction = source.action;
      const targetAction = target.action;

      if (sourceAction === targetAction) {
        if (!DUNGEONS.includes(sourceAction)) return current;

        const reordered = [...current];
        const sourceIndex = reordered.findIndex(p => p.id === sourceId);
        const targetIndex = reordered.findIndex(p => p.id === targetId);
        [reordered[sourceIndex], reordered[targetIndex]] = [
          reordered[targetIndex],
          reordered[sourceIndex],
        ];
        return reordered;
      }

      return current.map(p => {
        if (p.id === sourceId) return { ...p, action: targetAction };
        if (p.id === targetId) return { ...p, action: sourceAction };
        return p;
      });
    });
  }

  function changePetClass(petId, petClass) {
    setPets(current => current.map(pet =>
      pet.id === petId ? { ...pet, petClass } : pet
    ));
  }

  function moveToEmpty(sourceId, destination) {
    if (!sourceId) return;

    setPets(current => {
      const source = current.find(p => p.id === sourceId);
      if (!source) return current;

      const occupants = current.filter(
        p => p.action === destination
      );

      if (destination !== "Available" && occupants.length >= 6) {
        return current;
      }

      return current.map(p =>
        p.id === sourceId ? { ...p, action: destination } : p
      );
    });
  }

  function startDragging(pet) {
    dropHandled.current = false;
    setDragged(pet);
  }

  function endDragging(petId) {
    if (!dropHandled.current) {
      moveToEmpty(petId, "Available");
    }
    dropHandled.current = false;
    setDragged(null);
  }

  function handlePetDrop(sourceId, targetId) {
    dropHandled.current = true;
    movePet(sourceId, targetId);
  }

  function renderPet(pet) {
    return (
      <PetCard
        key={pet.id}
        pet={pet}
        onDragStart={startDragging}
        onDragEnd={endDragging}
        onDrop={handlePetDrop}
        onClassChange={changePetClass}
      />
    );
  }

  function renderDropZone(destination, children, count) {
    return (
      <div
        className="pet-grid"
        onDragOver={e => e.preventDefault()}
        onDrop={e => {
          if (e.target === e.currentTarget && dragged) {
            dropHandled.current = true;
            moveToEmpty(dragged.id, destination);
          }
          setDragged(null);
        }}
      >
        {children}
        {count < 6 && destination !== "Available" &&
          Array.from({ length: 6 - count }).map((_, i) => (
            <div
              key={i}
              className="empty-slot"
              onDragOver={e => e.preventDefault()}
              onDrop={e => {
                e.preventDefault();
                e.stopPropagation();
                if (dragged) {
                  dropHandled.current = true;
                  moveToEmpty(dragged.id, destination);
                }
              }}
            >
              <span>+ Drop pet here</span>
            </div>
          ))
        }
      </div>
    );
  }

  function renderDungeonEvents(dungeon, team) {
    const events = DUNGEON_EVENTS[dungeon];
    if (!events.length) return null;

    const eventResults = events.map(event => {
      const counts = event.requirements.map(requirement => ({
        ...requirement,
        actual: team.filter(pet =>
          requirement.type === "element"
            ? pet.name === "Chameleon" ||
              (pet.name === "Spoon"
                ? requirement.value !== "Neutral"
                : pet.element === requirement.value)
            : pet.petClass === requirement.value ||
              ["Book", "Nothing", "Nugget"].includes(pet.name)
        ).length,
      }));

      return {
        ...event,
        counts,
        passed: counts.every(
          requirement => requirement.actual >= requirement.count
        ),
      };
    });

    const passedCount = eventResults.filter(event => event.passed).length;

    return (
      <details className="dungeon-events">
        <summary className="events-summary">
          <span>Events and Traps</span>
          <span className={`event-summary-count ${passedCount === events.length ? "event-summary-all-passed" : ""}`}>
            {passedCount}/{events.length} pass
          </span>
        </summary>
        <div className="events-content">
          {[1, 2, 3].map(depth => {
            const depthEvents = eventResults.filter(event => event.depth === depth);
            if (!depthEvents.length) return null;

            return (
              <section className="event-depth" key={depth}>
                <h5>D{depth}</h5>
                <div className="event-list">
                  {depthEvents.map(event => (
                    <div className={`event-card ${event.passed ? "event-passed" : "event-unmet"}`} key={event.name}>
                      <div className="event-heading">
                        <strong>{event.name}</strong>
                        <span className="event-status">{event.passed ? "Pass" : "Not met"}</span>
                      </div>
                      <ul>
                        {event.counts.map(requirement => (
                          <li key={`${requirement.type}-${requirement.value}`}>
                            {requirement.value}: {Math.min(requirement.actual, requirement.count)}/{requirement.count}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </details>
    );
  }

  const filteredAvailable = available.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.petClass.toLowerCase().includes(search.toLowerCase())
  );

  const filteredAvailablePets = filteredAvailable.filter(pet => {
    if (
      hideCrafters &&
      ["Alchemist", "Blacksmith"].includes(pet.petClass)
    ) {
      return false;
    }

    if (
      hideAdventurers &&
      pet.petClass === "Adventurer"
    ) {
      return false;
    }

    if (
      hideUnevolved &&
      Number(pet.classLevel) === 0
    ) {
      return false;
    }

    return true;
  });

  return (
    <main className="app">
      <header className="header">
        <div>
          <div className="eyebrow">IDLING TO RULE THE GODS</div>
          <h1>Dungeon Manager</h1>
          <p>
            This tool helps you build your (or someone else's) teams. To help someone else, they need to send you their pet export, 
            then you can arrange teams and send them a screenshot of the final teams.
            <br />
            The initial order of pets in the team is determined by the default sort of pets,
            and doesn't necessarily match what is actually in game.
            <br />
            This tool doesn't include Infinity Towers or D4, as it's assumed that players have a
            better understanding of team composition when they reach that point.
          </p>
        </div>

        <button onClick={() => setShowImport(!showImport)}>
          {pets.length ? "Import / Replace Pets" : "Import Pets"}
        </button>
      </header>

      {showImport && (
        <section className="import-panel">
          <h2>Import your pets</h2>
          <p>Paste your complete in-game pet export below.</p>

          <textarea
            value={importText}
            onChange={e => setImportText(e.target.value)}
            placeholder="Name;Element;Growth;Dungeon Level;..."
          />

          {error && <p className="error">{error}</p>}

          <button onClick={importPets}>
            Import Pet Data
          </button>
        </section>
      )}

      {pets.length === 0 ? (
        <section className="empty-state">
          <div className="large-icon">🐾</div>
          <h2>Welcome, Pet Manager</h2>
          <p>Import your game data to see your dungeon teams.</p>
          <button onClick={() => setShowImport(true)}>
            Import Pets
          </button>
        </section>
      ) : (
        <>
          <section>
            <div className="section-heading">
              <div>
                <h2>Dungeon Teams</h2>
                <p>Drag a pet onto another pet to swap teams or rearrange the team. Drop a team pet outside a drop zone to return it to Available Pets.</p>
              </div>
            </div>
            {pets.some(pet => !pet.element) && (
              <p className="element-warning">
                Some saved pets have no element data. Re-import a pet export to enable accurate element event checks.
              </p>
            )}

            <div className="dungeon-list">
              {DUNGEONS.map((name, i) => (
                <article
                  className={`dungeon dungeon-${i}`}
                  key={name}
                  onDragOver={e => e.preventDefault()}
                  onDrop={e => {
                    if (e.target === e.currentTarget && dragged) {
                      dropHandled.current = true;
                      moveToEmpty(dragged.id, name);
                    }
                  }}
                  style={{ paddingBottom: 10 }}
                >
                  <div className="dungeon-header">
                    <div>
                      <h3>{name}</h3>
                    </div>
                    <span className="team-count">
                      {teams[name].length} / 6
                    </span>
                  </div>

                  {renderDropZone(
                    name,
                    teams[name].map(renderPet),
                    teams[name].length
                  )}
                  {renderDungeonEvents(name, teams[name])}
                </article>
              ))}
            </div>
          </section>

          <section className="available-section">
            <div className="section-heading">
              <div>
                <h2>Available Pets</h2>
                <p>Drag these pets into a dungeon team.</p>
              </div>
              <span className="team-count">
                {available.length} pets
              </span>
            </div>

            <div className="available-filters">
              <label>
                <input
                  type="checkbox"
                  checked={hideCrafters}
                  onChange={e => setHideCrafters(e.target.checked)}
                />
                Hide Crafters
              </label>

              <label>
                <input
                  type="checkbox"
                  checked={hideAdventurers}
                  onChange={e => setHideAdventurers(e.target.checked)}
                />
                Hide Adventurers
              </label>

              <label>
                <input
                  type="checkbox"
                  checked={hideUnevolved}
                  onChange={e => setHideUnevolved(e.target.checked)}
                />
                Hide Unevolved Pets
              </label>
            </div>

            <input
              className="search"
              placeholder="Search pets or classes..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />

            {renderDropZone(
              "Available",
              filteredAvailablePets.map(renderPet),
              6
            )}

            {filteredAvailablePets.length === 0 && (
              <p className="muted">No matching available pets.</p>
            )}
          </section>
        </>
      )}

      <footer className="app-footer">
        <p>
          Pet artwork sourced from{" "}
          <a
            href="https://itrtg.wiki.gg/wiki/Pets"
            target="_blank"
            rel="noopener noreferrer"
          >
            Idling to Rule the Gods Wiki
          </a>.
        </p>
        <p>
          Artwork belongs to its respective creators and is
          subject to the licensing terms of the wiki.
        </p>
      </footer>
    </main>
  );
}

export default App;
