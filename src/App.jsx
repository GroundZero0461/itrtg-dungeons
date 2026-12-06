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
      dungeonLevel: get("Dungeon Level"),
      petClass: get("Class"),
      classLevel: get("Class Level"),
      unlocked: get("Unlocked").toLowerCase() === "yes",
      action: DUNGEONS.includes(action) ? action : "Available",
    };
  }).filter(p => p.name);
}

function PetCard({ pet, onDragStart, onDrop }) {
  const cardRef = useRef(null);

  return (
    <div
      ref={cardRef}
      className="pet-card"
      draggable
      onDragStart={e => {
        e.dataTransfer.setData("petId", pet.id);
        onDragStart?.(pet);
      }}
      onDragOver={e => e.preventDefault()}
      onDrop={e => {
        e.preventDefault();
        onDrop?.(
          e.dataTransfer.getData("petId"),
          pet.id
        );
      }}
    >
      <div className="pet-image">
        <img
          src={`/pet-images/${encodeURIComponent(pet.name)}.png`}
          alt={`${pet.name} evolved`}
          onError={e => {
            e.currentTarget.style.display = "none";
          }}
        />
      </div>

      <div className="pet-info">
        <strong>{pet.name}</strong>
        <span>Dungeon Lv. {pet.dungeonLevel}</span>
        <span>
          {pet.petClass} · Lv. {pet.classLevel}
        </span>
      </div>
    </div>
  );
}

function App() {
  const [pets, setPets] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  });

  const [importText, setImportText] = useState("");
  const [showImport, setShowImport] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [dragged, setDragged] = useState(null);
  const [hideCrafters, setHideCrafters] = useState(false);
  const [hideAdventurers, setHideAdventurers] = useState(false);
  const [hideUnevolved, setHideUnevolved] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pets));
  }, [pets]);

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

      return current.map(p => {
        if (p.id === sourceId) return { ...p, action: targetAction };
        if (p.id === targetId) return { ...p, action: sourceAction };
        return p;
      });
    });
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

  function renderPet(pet) {
    return (
      <PetCard
        key={pet.id}
        pet={pet}
        onDragStart={setDragged}
        onDrop={movePet}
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
                if (dragged) moveToEmpty(dragged.id, destination);
              }}
            >
              <span>+ Drop pet here</span>
            </div>
          ))
        }
      </div>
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
            The order of pets in the team is determined by the default sort of pets, and can't be changed.
            This tool doesn't include Infinity Tower teams.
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
          <section className="summary">
            <div><strong>{pets.length}</strong><span>Total Pets</span></div>
            <div><strong>{pets.length - available.length}</strong><span>In Dungeons</span></div>
            <div><strong>{available.length}</strong><span>Available</span></div>
            <div><strong>5</strong><span>Dungeons</span></div>
          </section>

          <section>
            <div className="section-heading">
              <div>
                <h2>Dungeon Teams</h2>
                <p>Drag pets onto other pets to swap assignments.</p>
              </div>
            </div>

            <div className="dungeon-list">
              {DUNGEONS.map((name, i) => (
                <article
                  className={`dungeon dungeon-${i}`}
                  key={name}
                  onDragOver={e => e.preventDefault()}
                  onDrop={e => {
                    if (e.target === e.currentTarget && dragged) {
                      moveToEmpty(dragged.id, name);
                    }
                  }}
                >
                  <div className="dungeon-header">
                    <div>
                      <span className="dungeon-number">
                        DUNGEON 0{i + 1}
                      </span>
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
